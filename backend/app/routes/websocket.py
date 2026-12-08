"""Live interview channel.

Connect with `/ws/interview/{interview_id}?token=<JWT>`. The first message is a
`connected` event containing the interview and its questions. Supported client
events: `ping`, `answer`, `next`, `end`.
"""

from __future__ import annotations

import json
import logging

from fastapi import APIRouter, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.enums import InterviewStatus
from app.services import interview_service
from app.services.evaluation_service import evaluate_answer
from app.utils.deps import get_user_from_token
from app.utils.serializers import interview_detail_dict, question_dict

logger = logging.getLogger(__name__)

router = APIRouter(tags=["WebSocket"])


def _next_question(interview) -> dict | None:
    for question in interview.questions:
        if question.answer is None and not question.is_follow_up:
            return question_dict(question)
    for question in interview.questions:
        if question.answer is None:
            return question_dict(question)
    return None


async def _send(websocket: WebSocket, payload: dict) -> None:
    await websocket.send_text(json.dumps(payload, default=str))


@router.websocket("/ws/interview/{interview_id}")
async def interview_websocket(
    websocket: WebSocket,
    interview_id: str,
    token: str | None = Query(default=None, description="JWT access token"),
) -> None:
    await websocket.accept()
    db: Session = SessionLocal()

    try:
        if not token:
            header = websocket.headers.get("authorization", "")
            token = header.removeprefix("Bearer ").strip() or None

        try:
            user = get_user_from_token(db, token)
        except HTTPException:
            await _send(websocket, {"type": "error", "detail": "Invalid or missing token"})
            await websocket.close(code=1008)
            return

        try:
            interview = interview_service.get_owned_interview(db, user.id, interview_id, detail=True)
        except HTTPException:
            await _send(websocket, {"type": "error", "detail": "Interview not found"})
            await websocket.close(code=4404)
            return

        await _send(
            websocket,
            {
                "type": "connected",
                "interview": interview_detail_dict(interview),
                "next_question": _next_question(interview),
            },
        )

        while True:
            raw = await websocket.receive_text()
            try:
                event = json.loads(raw)
            except json.JSONDecodeError:
                await _send(websocket, {"type": "error", "detail": "Messages must be valid JSON"})
                continue

            event_type = event.get("type")

            if event_type == "ping":
                await _send(websocket, {"type": "pong"})
                continue

            db.expire_all()
            interview = interview_service.get_owned_interview(db, user.id, interview_id, detail=True)
            if interview.status != InterviewStatus.IN_PROGRESS:
                await _send(
                    websocket,
                    {"type": "error", "detail": "Interview is not in progress", "status": interview.status.value},
                )
                continue

            if event_type == "answer":
                question_id = str(event.get("question_id", ""))
                answer_text = str(event.get("answer_text", "")).strip()
                if not answer_text:
                    await _send(websocket, {"type": "error", "detail": "answer_text is required"})
                    continue

                question = interview_service.find_question(db, interview.id, question_id)
                if not question:
                    await _send(websocket, {"type": "error", "detail": "Question not found"})
                    continue

                evaluation = await evaluate_answer(
                    question.text,
                    answer_text,
                    list(question.expected_concepts or []),
                    interview.job_role,
                    interview.difficulty,
                )
                interview_service.save_answer(db, interview, question, answer_text, evaluation)
                db.expire_all()
                interview = interview_service.get_owned_interview(db, user.id, interview_id, detail=True)

                await _send(
                    websocket,
                    {
                        "type": "evaluation",
                        "question_id": question.id,
                        "scores": {
                            "relevance": evaluation["relevance_score"],
                            "technical": evaluation["technical_score"],
                            "communication": evaluation["communication_score"],
                            "problem_solving": evaluation["problem_solving_score"],
                            "overall": evaluation["overall_score"],
                        },
                        "missing_concepts": evaluation.get("missing_concepts", []),
                        "feedback": evaluation.get("feedback", ""),
                        "evaluation_source": evaluation.get("evaluation_source", "heuristic"),
                        "next_question": _next_question(interview),
                    },
                )
                continue

            if event_type == "next":
                await _send(websocket, {"type": "question", "next_question": _next_question(interview)})
                continue

            if event_type == "end":
                try:
                    await interview_service.end_interview(db, interview)
                except HTTPException as exc:
                    await _send(websocket, {"type": "error", "detail": exc.detail})
                    continue
                db.refresh(interview)
                await _send(
                    websocket,
                    {
                        "type": "interview_completed",
                        "interview_id": interview.id,
                        "score": interview.score,
                        "redirect": f"/interview/results/{interview.id}",
                    },
                )
                await websocket.close(code=1000)
                return

            await _send(websocket, {"type": "error", "detail": f"Unknown event type '{event_type}'"})

    except WebSocketDisconnect:
        return
    except Exception:  # pragma: no cover - defensive logging for live sockets
        logger.exception("WebSocket interview error")
        try:
            await _send(websocket, {"type": "error", "detail": "Unexpected server error"})
        except RuntimeError:
            pass
    finally:
        db.close()
