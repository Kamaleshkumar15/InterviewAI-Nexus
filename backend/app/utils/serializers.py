"""Response serializers shared by REST routes and the WebSocket handler."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.models.answer import InterviewAnswer
from app.models.enums import FeedbackKind
from app.models.interview import Interview
from app.models.question import InterviewQuestion


def _utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def answer_dict(answer: InterviewAnswer) -> dict[str, Any]:
    return {
        "id": answer.id,
        "answer_text": answer.answer_text,
        "relevance_score": answer.relevance_score,
        "technical_score": answer.technical_score,
        "communication_score": answer.communication_score,
        "problem_solving_score": answer.problem_solving_score,
        "missing_concepts": list(answer.missing_concepts or []),
        "feedback": answer.feedback,
        "created_at": _utc(answer.created_at),
    }


def question_dict(question: InterviewQuestion) -> dict[str, Any]:
    return {
        "id": question.id,
        "order_index": question.order_index,
        "text": question.text,
        "category": question.category,
        "difficulty": question.difficulty,
        "is_follow_up": question.is_follow_up,
        "parent_question_id": question.parent_question_id,
        "answer": answer_dict(question.answer) if question.answer else None,
    }


def interview_dict(interview: Interview) -> dict[str, Any]:
    return {
        "id": interview.id,
        "job_role": interview.job_role,
        "interview_type": interview.interview_type,
        "difficulty": interview.difficulty,
        "experience_level": interview.experience_level,
        "duration_minutes": interview.duration_minutes,
        "total_questions": interview.total_questions,
        "language": interview.language,
        "status": interview.status,
        "current_question_index": interview.current_question_index,
        "score": interview.score,
        "answered_questions": sum(1 for question in interview.questions if question.answer is not None),
        "started_at": _utc(interview.started_at),
        "ended_at": _utc(interview.ended_at),
        "created_at": _utc(interview.created_at),
        "updated_at": _utc(interview.updated_at),
    }


def interview_detail_dict(interview: Interview) -> dict[str, Any]:
    data = interview_dict(interview)
    data["questions"] = [question_dict(question) for question in interview.questions]
    data["result"] = (
        {
            "overall_score": interview.result.overall_score,
            "technical_score": interview.result.technical_score,
            "communication_score": interview.result.communication_score,
            "relevance_score": interview.result.relevance_score,
            "problem_solving_score": interview.result.problem_solving_score,
            "summary": interview.result.summary,
            "generated_at": _utc(interview.result.generated_at),
        }
        if interview.result
        else None
    )
    return data


def _feedback_by_kind(interview: Interview, kind: FeedbackKind) -> list[str]:
    return [item.content for item in interview.feedback if item.kind == kind]


def result_dict(interview: Interview) -> dict[str, Any]:
    if not interview.result:
        raise ValueError("Interview has no stored result")
    result = interview.result
    ordered_answers = sorted(
        interview.answers,
        key=lambda a: (a.question.order_index if a.question else 0, a.created_at),
    )
    question_feedback = []
    for answer in ordered_answers:
        question = answer.question
        question_feedback.append(
            {
                "question_id": answer.question_id,
                "question": question.text if question else "",
                "answer": answer.answer_text,
                "score": int(
                    round(
                        (
                            answer.relevance_score
                            + answer.technical_score
                            + answer.communication_score
                            + answer.problem_solving_score
                        )
                        / 4
                    )
                ),
                "feedback": answer.feedback,
                "missing_concepts": list(answer.missing_concepts or []),
            }
        )

    return {
        "interview_id": interview.id,
        "job_role": interview.job_role,
        "interview_type": interview.interview_type.value,
        "difficulty": interview.difficulty,
        "experience_level": interview.experience_level,
        "language": interview.language,
        "completed_at": _utc(interview.ended_at),
        "overall_score": result.overall_score,
        "technical_score": result.technical_score,
        "communication_score": result.communication_score,
        "relevance_score": result.relevance_score,
        "problem_solving_score": result.problem_solving_score,
        "summary": result.summary,
        "strengths": _feedback_by_kind(interview, FeedbackKind.STRENGTH),
        "weaknesses": _feedback_by_kind(interview, FeedbackKind.WEAKNESS),
        "improvements": _feedback_by_kind(interview, FeedbackKind.IMPROVEMENT),
        "learning_topics": _feedback_by_kind(interview, FeedbackKind.TOPIC),
        "question_feedback": question_feedback,
        "evaluation_source": result.evaluation_source,
    }
