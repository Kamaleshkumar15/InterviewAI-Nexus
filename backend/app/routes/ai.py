from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.enums import InterviewStatus
from app.models.user import User
from app.schemas.ai import (
    AnswerEvaluationResponse,
    EvaluateAnswerRequest,
    FollowUpRequest,
    FollowUpResponse,
    GenerateQuestionRequest,
    GeneratedQuestionResponse,
)
from app.services import interview_service
from app.services.evaluation_service import evaluate_answer
from app.utils.deps import get_current_user

router = APIRouter(prefix="/ai", tags=["AI Interview"])


def _active_interview(db: Session, user: User, interview_id: str):
    interview = interview_service.get_owned_interview(db, user.id, interview_id, detail=True)
    if interview.status != InterviewStatus.IN_PROGRESS:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Interview must be in progress. Call /interviews/{id}/start first.",
        )
    return interview


def _get_question(db: Session, interview, question_id: str):
    question = interview_service.find_question(db, interview.id, question_id)
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found for this interview")
    return question


@router.post("/generate-question", response_model=GeneratedQuestionResponse)
async def generate_question(
    payload: GenerateQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = _active_interview(db, current_user, payload.interview_id)
    question = await interview_service.generate_question(
        db, interview, category=payload.category, difficulty=payload.difficulty.value if payload.difficulty else None
    )
    return {
        "id": question.id,
        "interview_id": question.interview_id,
        "order_index": question.order_index,
        "text": question.text,
        "category": question.category,
        "difficulty": question.difficulty,
        "is_follow_up": question.is_follow_up,
    }


@router.post("/evaluate-answer", response_model=AnswerEvaluationResponse)
async def evaluate_candidate_answer(
    payload: EvaluateAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = _active_interview(db, current_user, payload.interview_id)
    question = _get_question(db, interview, payload.question_id)

    evaluation = await evaluate_answer(
        question.text,
        payload.answer_text,
        list(question.expected_concepts or []),
        interview.job_role,
        interview.difficulty,
    )
    interview_service.save_answer(db, interview, question, payload.answer_text, evaluation)

    return {
        "question_id": question.id,
        "relevance_score": evaluation["relevance_score"],
        "technical_score": evaluation["technical_score"],
        "communication_score": evaluation["communication_score"],
        "problem_solving_score": evaluation["problem_solving_score"],
        "overall_score": evaluation["overall_score"],
        "missing_concepts": evaluation.get("missing_concepts", []),
        "strengths": evaluation.get("strengths", []),
        "feedback": evaluation.get("feedback", ""),
        "follow_up_question": None,
        "evaluation_source": evaluation.get("evaluation_source", "heuristic"),
    }


@router.post("/follow-up-question", response_model=FollowUpResponse)
async def create_follow_up_question(
    payload: FollowUpRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = _active_interview(db, current_user, payload.interview_id)
    question = _get_question(db, interview, payload.question_id)

    follow_up, reason = await interview_service.generate_follow_up(
        db, interview, question, payload.answer_text
    )
    return {
        "id": follow_up.id,
        "interview_id": follow_up.interview_id,
        "order_index": follow_up.order_index,
        "text": follow_up.text,
        "category": follow_up.category,
        "difficulty": follow_up.difficulty,
        "is_follow_up": True,
        "reason": reason,
    }
