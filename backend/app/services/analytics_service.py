"""Analytics aggregation for the dashboard and performance pages."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.interview import Interview
from app.models.enums import InterviewStatus

DIMENSION_MAP = {
    "technical_score": "Technical knowledge",
    "communication_score": "Communication",
    "relevance_score": "Answer relevance",
    "problem_solving_score": "Problem solving",
}


def _all_interviews(db: Session, user_id: str) -> list[Interview]:
    return list(
        db.execute(
            select(Interview)
            .where(Interview.user_id == user_id)
            .options(selectinload(Interview.result))
            .order_by(Interview.created_at.asc())
        )
        .scalars()
        .all()
    )


def _round(value: float) -> float:
    return round(float(value), 1)


def _skill_scores(completed: list[Interview]) -> list[dict[str, Any]]:
    scored = [item for item in completed if item.result is not None]
    skills: list[dict[str, Any]] = []
    for field, label in DIMENSION_MAP.items():
        values = [getattr(item.result, field) for item in scored]
        skills.append({"skill": label, "score": _round(sum(values) / len(values)) if values else 0.0})
    return skills


def dashboard_analytics(db: Session, user_id: str) -> dict[str, Any]:
    interviews = _all_interviews(db, user_id)
    completed = [item for item in interviews if item.status == InterviewStatus.COMPLETED]
    in_progress = [item for item in interviews if item.status == InterviewStatus.IN_PROGRESS]

    scores = [item.score for item in completed if item.score is not None]
    average_score = _round(sum(scores) / len(scores)) if scores else 0.0

    improvement = 0.0
    if len(scores) >= 2 and scores[0] > 0:
        improvement = _round(((scores[-1] - scores[0]) / scores[0]) * 100)

    recent = sorted(interviews, key=lambda item: item.created_at, reverse=True)[:5]

    return {
        "total_interviews": len(interviews),
        "completed_interviews": len(completed),
        "in_progress_interviews": len(in_progress),
        "average_score": average_score,
        "improvement_percentage": improvement,
        "practice_minutes": sum(item.duration_minutes for item in completed),
        "skill_scores": _skill_scores(completed),
        "recent_interviews": [
            {
                "id": item.id,
                "job_role": item.job_role,
                "interview_type": item.interview_type.value,
                "status": item.status.value,
                "score": item.score,
                "created_at": item.created_at.isoformat(),
            }
            for item in recent
        ],
    }


def performance_analytics(db: Session, user_id: str) -> dict[str, Any]:
    interviews = _all_interviews(db, user_id)
    completed = [item for item in interviews if item.status == InterviewStatus.COMPLETED]

    trend = [
        {
            "label": item.created_at.strftime("%d %b"),
            "date": item.created_at.date().isoformat(),
            "score": float(item.score or 0),
        }
        for item in completed[-20:]
    ]

    distribution: dict[str, int] = {}
    for item in interviews:
        key = item.interview_type.value
        distribution[key] = distribution.get(key, 0) + 1

    today = datetime.now(timezone.utc).date()
    activity = []
    for offset in range(13, -1, -1):
        day: date = today - timedelta(days=offset)
        count = sum(1 for item in interviews if item.created_at.date() == day)
        activity.append({"date": day.isoformat(), "interviews": count})

    answered_questions = sum(
        1 for item in completed for question in item.questions if question.answer is not None
    ) if completed else 0

    return {
        "score_trend": trend,
        "skill_breakdown": _skill_scores(completed),
        "category_distribution": [
            {"category": category, "count": count} for category, count in sorted(distribution.items())
        ],
        "activity": activity,
        "total_answered_questions": answered_questions,
    }
