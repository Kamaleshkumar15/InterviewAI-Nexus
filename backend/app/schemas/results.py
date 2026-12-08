from datetime import datetime

from pydantic import BaseModel


class QuestionFeedbackRead(BaseModel):
    question_id: str | None = None
    question: str
    answer: str
    score: int
    feedback: str
    missing_concepts: list[str] = []


class ResultRead(BaseModel):
    interview_id: str
    job_role: str
    interview_type: str
    difficulty: str
    experience_level: str
    language: str
    completed_at: datetime | None
    overall_score: float
    technical_score: float
    communication_score: float
    relevance_score: float
    problem_solving_score: float
    summary: str
    strengths: list[str]
    weaknesses: list[str]
    improvements: list[str]
    learning_topics: list[str]
    question_feedback: list[QuestionFeedbackRead]
    evaluation_source: str
