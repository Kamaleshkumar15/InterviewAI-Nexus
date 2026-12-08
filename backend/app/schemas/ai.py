from pydantic import BaseModel, Field, field_validator

from app.models.enums import Difficulty


class GenerateQuestionRequest(BaseModel):
    interview_id: str
    category: str | None = None
    difficulty: Difficulty | None = None


class FollowUpRequest(BaseModel):
    interview_id: str
    question_id: str
    answer_text: str = Field(min_length=1, max_length=8000)

    @field_validator("answer_text")
    @classmethod
    def strip_answer(cls, value: str) -> str:
        return value.strip()


class EvaluateAnswerRequest(FollowUpRequest):
    category: str | None = None


class AnswerEvaluationResponse(BaseModel):
    question_id: str
    relevance_score: int
    technical_score: int
    communication_score: int
    problem_solving_score: int
    overall_score: int
    missing_concepts: list[str]
    strengths: list[str]
    feedback: str
    follow_up_question: str | None = None
    evaluation_source: str = "heuristic"


class FollowUpResponse(BaseModel):
    id: str
    interview_id: str
    order_index: int
    text: str
    category: str
    difficulty: str
    is_follow_up: bool = True
    reason: str = ""


class GeneratedQuestionResponse(BaseModel):
    id: str
    interview_id: str
    order_index: int
    text: str
    category: str
    difficulty: str
    is_follow_up: bool = False
