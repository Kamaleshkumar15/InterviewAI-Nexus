from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.models.enums import FeedbackKind

if TYPE_CHECKING:
    from app.models.interview import Interview


class InterviewFeedback(Base):
    __tablename__ = "interview_feedback"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    interview_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("interviews.id", ondelete="CASCADE"), index=True, nullable=False
    )
    question_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("interview_questions.id", ondelete="CASCADE")
    )
    kind: Mapped[FeedbackKind] = mapped_column(
        SAEnum(FeedbackKind, native_enum=False, length=20, values_callable=lambda e: [i.value for i in e]),
        nullable=False,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    score: Mapped[int | None] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    interview: Mapped[Interview] = relationship(back_populates="feedback")
