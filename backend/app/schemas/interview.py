from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import Difficulty, InterviewStatus, InterviewType


class InterviewCreate(BaseModel):
    job_role: str = Field(min_length=2, max_length=120)
    interview_type: InterviewType = InterviewType.TECHNICAL
    difficulty: Difficulty = Difficulty.INTERMEDIATE
    experience_level: str = Field(default="fresher", min_length=1, max_length=50)
    duration_minutes: int = Field(default=20, ge=5, le=120)
    total_questions: int = Field(default=10, ge=1, le=30)
    language: str = Field(default="English", min_length=2, max_length=30)

    @field_validator("job_role", "experience_level", "language")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return " ".join(value.split())

    @field_validator("interview_type", "difficulty", mode="before")
    @classmethod
    def normalize_enum(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip().lower()
        return value


class AnswerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    answer_text: str
    relevance_score: int
    technical_score: int
    communication_score: int
    problem_solving_score: int
    missing_concepts: list[Any]
    feedback: str
    created_at: datetime


class QuestionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    order_index: int
    text: str
    category: str
    difficulty: str
    is_follow_up: bool
    parent_question_id: str | None = None
    answer: AnswerRead | None = None


class ResultSummary(BaseModel):
    overall_score: float
    technical_score: float
    communication_score: float
    relevance_score: float
    problem_solving_score: float
    summary: str
    generated_at: datetime


class InterviewRead(BaseModel):
    id: str
    job_role: str
    interview_type: InterviewType
    difficulty: str
    experience_level: str
    duration_minutes: int
    total_questions: int
    language: str
    status: InterviewStatus
    current_question_index: int
    score: float | None = None
    answered_questions: int = 0
    started_at: datetime | None = None
    ended_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class InterviewDetail(InterviewRead):
    questions: list[QuestionRead] = Field(default_factory=list)
    result: ResultSummary | None = None


class InterviewListResponse(BaseModel):
    items: list[InterviewRead]
    total: int
    limit: int
    offset: int
