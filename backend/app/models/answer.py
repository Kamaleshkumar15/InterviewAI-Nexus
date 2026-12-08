from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, CheckConstraint, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.interview import Interview
    from app.models.question import InterviewQuestion


class InterviewAnswer(TimestampMixin, Base):
    __tablename__ = "interview_answers"
    __table_args__ = (
        CheckConstraint("relevance_score >= 0 AND relevance_score <= 100", name="ck_answers_relevance"),
        CheckConstraint("technical_score >= 0 AND technical_score <= 100", name="ck_answers_technical"),
        CheckConstraint("communication_score >= 0 AND communication_score <= 100", name="ck_answers_communication"),
        CheckConstraint("problem_solving_score >= 0 AND problem_solving_score <= 100", name="ck_answers_problem"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    interview_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("interviews.id", ondelete="CASCADE"), index=True, nullable=False
    )
    question_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("interview_questions.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    answer_text: Mapped[str] = mapped_column(Text, nullable=False)
    audio_url: Mapped[str | None] = mapped_column(String(500))
    audio_duration_seconds: Mapped[float | None] = mapped_column(Float)

    relevance_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    technical_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    communication_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    problem_solving_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    missing_concepts: Mapped[list[Any]] = mapped_column(JSON, default=list, nullable=False)
    feedback: Mapped[str] = mapped_column(Text, default="", nullable=False)
    evaluation_source: Mapped[str] = mapped_column(String(20), default="heuristic", nullable=False)

    interview: Mapped[Interview] = relationship(back_populates="answers")
    question: Mapped[InterviewQuestion] = relationship(back_populates="answer")
