from pydantic import BaseModel


class SkillScore(BaseModel):
    skill: str
    score: float


class TrendPoint(BaseModel):
    label: str
    date: str
    score: float


class CategoryCount(BaseModel):
    category: str
    count: int


class ActivityPoint(BaseModel):
    date: str
    interviews: int


class RecentInterview(BaseModel):
    id: str
    job_role: str
    interview_type: str
    status: str
    score: float | None
    created_at: str


class DashboardAnalytics(BaseModel):
    total_interviews: int
    completed_interviews: int
    in_progress_interviews: int
    average_score: float
    improvement_percentage: float
    practice_minutes: int
    skill_scores: list[SkillScore]
    recent_interviews: list[RecentInterview]


class PerformanceAnalytics(BaseModel):
    score_trend: list[TrendPoint]
    skill_breakdown: list[SkillScore]
    category_distribution: list[CategoryCount]
    activity: list[ActivityPoint]
    total_answered_questions: int
