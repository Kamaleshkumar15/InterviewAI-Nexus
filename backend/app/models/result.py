from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.interview import Interview


class InterviewResult(Base):
    __tablename__ = "interview_results"
    __table_args__ = (
        CheckConstraint("overall_score >= 0 AND overall_score <= 100", name="ck_results_overall"),
        CheckConstraint("technical_score >= 0 AND technical_score <= 100", name="ck_results_technical"),
        CheckConstraint("communication_score >= 0 AND communication_score <= 100", name="ck_results_communication"),
        CheckConstraint("relevance_score >= 0 AND relevance_score <= 100", name="ck_results_relevance"),
        CheckConstraint("problem_solving_score >= 0 AND problem_solving_score <= 100", name="ck_results_problem"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    interview_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("interviews.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    overall_score: Mapped[float] = mapped_column(Float, nullable=False)
    technical_score: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    communication_score: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    relevance_score: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    problem_solving_score: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    evaluation_source: Mapped[str] = mapped_column(String(20), default="heuristic", nullable=False)
    generated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    interview: Mapped[Interview] = relationship(back_populates="result")
