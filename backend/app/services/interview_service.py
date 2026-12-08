"""Interview lifecycle: creation, question flow, answer storage and completion."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.data.question_bank import questions_for
from app.models.answer import InterviewAnswer
from app.models.enums import InterviewStatus
from app.models.interview import Interview
from app.models.question import InterviewQuestion
from app.services.evaluation_service import build_result, generate_summary_payload
from app.services.llm_service import get_llm_service
from app.services.prompts import question_prompt

logger = logging.getLogger(__name__)


def get_owned_interview(db: Session, user_id: str, interview_id: str, *, detail: bool = False) -> Interview:
    query = select(Interview).where(Interview.id == interview_id, Interview.user_id == user_id)
    if detail:
        query = query.options(
            selectinload(Interview.questions).selectinload(InterviewQuestion.answer),
            selectinload(Interview.result),
        )
    interview = db.execute(query).scalar_one_or_none()
    if not interview:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview not found")
    return interview


def create_interview(db: Session, user_id: str, payload: Any) -> Interview:
    interview = Interview(
        user_id=user_id,
        job_role=payload.job_role,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty.value,
        experience_level=payload.experience_level,
        duration_minutes=payload.duration_minutes,
        total_questions=payload.total_questions,
        language=payload.language,
        status=InterviewStatus.PENDING,
    )
    db.add(interview)
    db.flush()

    generated = questions_for(
        payload.job_role,
        payload.interview_type.value,
        payload.difficulty.value,
        payload.total_questions,
    )
    if len(generated) < payload.total_questions:
        logger.warning("Question bank produced %s of %s questions", len(generated), payload.total_questions)

    for index, item in enumerate(generated):
        db.add(
            InterviewQuestion(
                interview_id=interview.id,
                order_index=index,
                text=item["text"],
                category=item["category"],
                difficulty=item["difficulty"],
                expected_concepts=item["concepts"],
            )
        )

    db.commit()
    db.refresh(interview)
    return interview


def list_interviews(
    db: Session,
    user_id: str,
    *,
    status_filter: str | None = None,
    job_role: str | None = None,
    interview_type: str | None = None,
    search: str | None = None,
    sort: str = "newest",
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[Interview], int]:
    from app.models.enums import InterviewType

    filters = [Interview.user_id == user_id]
    if status_filter:
        filters.append(Interview.status == InterviewStatus(status_filter))
    if job_role:
        filters.append(Interview.job_role == job_role)
    if interview_type:
        filters.append(Interview.interview_type == InterviewType(interview_type))
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(or_(Interview.job_role.ilike(pattern), Interview.language.ilike(pattern)))

    total = db.execute(select(func.count(Interview.id)).where(*filters)).scalar_one()

    ordering = {
        "oldest": Interview.created_at.asc(),
        "score_high": Interview.score.desc().nullslast(),
        "score_low": Interview.score.asc().nullsfirst(),
    }.get(sort, Interview.created_at.desc())

    interviews = (
        db.execute(
            select(Interview)
            .where(*filters)
            .options(selectinload(Interview.answers))
            .order_by(ordering)
            .limit(limit)
            .offset(offset)
        )
        .scalars()
        .all()
    )
    return list(interviews), total


def start_interview(db: Session, interview: Interview) -> Interview:
    if interview.status == InterviewStatus.COMPLETED:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Interview already completed")
    if interview.status == InterviewStatus.CANCELLED:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Interview was cancelled")

    if not interview.questions:
        generated = questions_for(
            interview.job_role, interview.interview_type.value, interview.difficulty, interview.total_questions
        )
        for index, item in enumerate(generated):
            db.add(
                InterviewQuestion(
                    interview_id=interview.id,
                    order_index=index,
                    text=item["text"],
                    category=item["category"],
                    difficulty=item["difficulty"],
                    expected_concepts=item["concepts"],
                )
            )
        db.flush()

    if interview.status == InterviewStatus.PENDING:
        interview.status = InterviewStatus.IN_PROGRESS
        interview.started_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(interview)
    return interview


async def end_interview(db: Session, interview: Interview) -> Interview:
    if interview.status == InterviewStatus.COMPLETED:
        return interview
    if interview.status == InterviewStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start the interview before ending it",
        )

    answers = list(interview.answers)
    if not answers:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submit at least one answer before ending the interview",
        )

    summary_payload = await generate_summary_payload(interview, answers)
    interview.ended_at = datetime.now(timezone.utc)
    build_result(db, interview, answers, summary_payload)
    db.commit()
    db.refresh(interview)
    return interview


def save_answer(
    db: Session,
    interview: Interview,
    question: InterviewQuestion,
    answer_text: str,
    evaluation: dict[str, Any],
) -> InterviewAnswer:
    answer = question.answer
    if answer is None:
        answer = InterviewAnswer(
            interview_id=interview.id,
            question_id=question.id,
            answer_text=answer_text,
            relevance_score=evaluation["relevance_score"],
            technical_score=evaluation["technical_score"],
            communication_score=evaluation["communication_score"],
            problem_solving_score=evaluation["problem_solving_score"],
            missing_concepts=evaluation.get("missing_concepts", []),
            feedback=evaluation.get("feedback", ""),
            evaluation_source=evaluation.get("evaluation_source", "heuristic"),
        )
        db.add(answer)
    else:
        answer.answer_text = answer_text
        answer.evaluation_source = evaluation.get("evaluation_source", "heuristic")
        answer.relevance_score = evaluation["relevance_score"]
        answer.technical_score = evaluation["technical_score"]
        answer.communication_score = evaluation["communication_score"]
        answer.problem_solving_score = evaluation["problem_solving_score"]
        answer.missing_concepts = evaluation.get("missing_concepts", [])
        answer.feedback = evaluation.get("feedback", "")

    interview.current_question_index = max(interview.current_question_index, question.order_index + 1)
    db.commit()
    db.refresh(answer)
    return answer


def find_question(db: Session, interview_id: str, question_id: str) -> InterviewQuestion | None:
    return db.execute(
        select(InterviewQuestion).where(
            InterviewQuestion.id == question_id, InterviewQuestion.interview_id == interview_id
        )
    ).scalar_one_or_none()


def transcript_text(interview: Interview, limit: int = 6) -> str:
    lines: list[str] = []
    for question in interview.questions[-limit:]:
        lines.append(f"Interviewer: {question.text}")
        if question.answer:
            lines.append(f"Candidate: {question.answer.answer_text[:500]}")
    return "\n".join(lines)


async def generate_question(
    db: Session,
    interview: Interview,
    category: str | None = None,
    difficulty: str | None = None,
) -> InterviewQuestion:
    llm = get_llm_service()
    next_index = max((question.order_index for question in interview.questions), default=-1) + 1
    chosen_difficulty = difficulty or interview.difficulty
    chosen_category = category or ("technical" if interview.interview_type.value == "technical" else interview.interview_type.value)

    generated_text: str | None = None
    concepts: list[str] = []

    payload = await llm.complete_json(
        "You are a senior interviewer who writes precise, fair questions. Return only valid JSON.",
        question_prompt(
            interview.job_role,
            interview.interview_type.value,
            chosen_difficulty,
            chosen_category,
            1,
        ),
    )
    if payload:
        questions = payload.get("questions")
        if isinstance(questions, list) and questions:
            first = questions[0]
            if isinstance(first, dict) and isinstance(first.get("text"), str) and first["text"].strip():
                generated_text = first["text"].strip()[:1500]
                raw_concepts = first.get("expected_concepts")
                if isinstance(raw_concepts, list):
                    concepts = [str(item)[:80] for item in raw_concepts][:8]
                if isinstance(first.get("category"), str) and first["category"].strip():
                    chosen_category = first["category"].strip()[:40]

    if not generated_text:
        existing = {question.text.lower() for question in interview.questions}
        pool = questions_for(
            interview.job_role,
            interview.interview_type.value,
            chosen_difficulty,
            interview.total_questions + 10,
        )
        fallback = next((item for item in pool if item["text"].lower() not in existing), None)
        if fallback is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="No further questions are available for this interview",
            )
        generated_text = fallback["text"]
        concepts = fallback["concepts"]
        chosen_category = fallback["category"]

    question = InterviewQuestion(
        interview_id=interview.id,
        order_index=next_index,
        text=generated_text,
        category=chosen_category,
        difficulty=chosen_difficulty,
        expected_concepts=concepts,
        is_follow_up=False,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


async def generate_follow_up(
    db: Session, interview: Interview, question: InterviewQuestion, answer_text: str
) -> tuple[InterviewQuestion, str]:
    from app.services.llm_service import get_llm_service
    from app.services.prompts import follow_up_prompt

    existing_answers = [q.answer for q in interview.questions if q.answer]
    missing: list[str] = []
    if existing_answers:
        missing = list(existing_answers[-1].missing_concepts or [])

    llm = get_llm_service()
    follow_up_text: str | None = None
    reason = "Probe the weakest part of the previous answer"

    payload = await llm.complete_json(
        "You are conducting a live interview. Return only valid JSON.",
        follow_up_prompt(question.text, answer_text, missing, transcript_text(interview)),
    )
    if payload and isinstance(payload.get("question"), str) and payload["question"].strip():
        follow_up_text = payload["question"].strip()[:1000]
        if isinstance(payload.get("reason"), str):
            reason = payload["reason"].strip()[:300]

    if not follow_up_text:
        if missing:
            follow_up_text = (
                f"Let's go deeper on one gap from your last answer: how would you handle "
                f"{missing[0]} in a real project, and what would you check first?"
            )
        else:
            follow_up_text = (
                "Can you walk me through a concrete example of that, including what you did "
                "and how you measured the outcome?"
            )

    next_index = max((item.order_index for item in interview.questions), default=-1) + 1
    follow_up = InterviewQuestion(
        interview_id=interview.id,
        order_index=next_index,
        text=follow_up_text,
        category=question.category,
        difficulty=interview.difficulty,
        expected_concepts=[],
        is_follow_up=True,
        parent_question_id=question.id,
    )
    db.add(follow_up)
    db.commit()
    db.refresh(follow_up)
    return follow_up, reason


def answered_count(interview: Interview) -> int:
    return sum(1 for question in interview.questions if question.answer is not None)
