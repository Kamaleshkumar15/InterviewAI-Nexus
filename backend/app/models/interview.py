from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Enum as SAEnum,
    Float,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.enums import InterviewStatus, InterviewType
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.answer import InterviewAnswer
    from app.models.feedback import InterviewFeedback
    from app.models.question import InterviewQuestion
    from app.models.result import InterviewResult
    from app.models.user import User


class Interview(TimestampMixin, Base):
    __tablename__ = "interviews"
    __table_args__ = (
        CheckConstraint("duration_minutes > 0", name="ck_interviews_duration_positive"),
        CheckConstraint("total_questions > 0", name="ck_interviews_questions_positive"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    job_role: Mapped[str] = mapped_column(String(120), nullable=False)
    interview_type: Mapped[InterviewType] = mapped_column(
        SAEnum(InterviewType, native_enum=False, length=20, values_callable=lambda e: [i.value for i in e]),
        default=InterviewType.TECHNICAL,
        nullable=False,
    )
    difficulty: Mapped[str] = mapped_column(String(20), default="intermediate", nullable=False)
    experience_level: Mapped[str] = mapped_column(String(50), default="fresher", nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    language: Mapped[str] = mapped_column(String(30), default="English", nullable=False)
    status: Mapped[InterviewStatus] = mapped_column(
        SAEnum(InterviewStatus, native_enum=False, length=20, values_callable=lambda e: [i.value for i in e]),
        default=InterviewStatus.PENDING,
        index=True,
        nullable=False,
    )
    current_question_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    score: Mapped[float | None] = mapped_column(Float)

    user: Mapped[User] = relationship(back_populates="interviews")
    questions: Mapped[list[InterviewQuestion]] = relationship(
        back_populates="interview",
        cascade="all, delete-orphan",
        order_by="InterviewQuestion.order_index",
    )
    answers: Mapped[list[InterviewAnswer]] = relationship(
        back_populates="interview", cascade="all, delete-orphan"
    )
    result: Mapped[InterviewResult | None] = relationship(
        back_populates="interview", cascade="all, delete-orphan", uselist=False
    )
    feedback: Mapped[list[InterviewFeedback]] = relationship(
        back_populates="interview", cascade="all, delete-orphan"
    )
