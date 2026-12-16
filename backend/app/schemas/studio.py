from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ResumeAnalyzeRequest(BaseModel):
    text: str = Field(min_length=20, max_length=60000)
    filename: str | None = Field(default=None, max_length=255)
    save_to_profile: bool = True


class ResumeAnalysisRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str | None
    skills: list[Any]
    email: str | None
    phone: str | None
    links: list[Any]
    sections: list[Any]
    years_experience: int | None
    completeness_score: float
    created_at: Any = None


class ResumeAnalyzeResponse(ResumeAnalysisRead):
    suggested_questions: list[str] = []
    word_count: int = 0


class JobMatchRequest(BaseModel):
    job_description: str = Field(min_length=20, max_length=60000)
    title: str | None = Field(default=None, max_length=255)
    resume_text: str | None = Field(default=None, max_length=60000)
    skills: list[str] | None = None


class JobAnalysisRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str | None
    match_score: float
    matched_skills: list[Any]
    missing_skills: list[Any]
    required_skills: list[Any]
    created_at: Any = None


class JobMatchResponse(JobAnalysisRead):
    extra_skills: list[str] = []
    suggested_questions: list[str] = []
    resume_source: str = "provided"


class CodingSubmissionCreate(BaseModel):
    challenge_id: str = Field(min_length=1, max_length=80)
    title: str = Field(default="", max_length=255)
    language: str = Field(default="javascript", max_length=32)
    code: str = Field(default="", max_length=60000)
    tests_passed: int = Field(default=0, ge=0, le=1000)
    tests_total: int = Field(default=0, ge=0, le=1000)
    passed: bool = False


class CodingSubmissionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    challenge_id: str
    title: str
    language: str
    code: str
    tests_passed: int
    tests_total: int
    score: float
    passed: bool
    created_at: Any = None


class SystemDesignCreate(BaseModel):
    title: str = Field(default="Untitled design", max_length=255)
    prompt: str = Field(default="", max_length=4000)
    nodes: list[dict[str, Any]] = Field(default_factory=list, max_length=60)
    edges: list[dict[str, Any]] = Field(default_factory=list, max_length=120)
    notes: str = Field(default="", max_length=20000)
    checklist: list[dict[str, Any]] = Field(default_factory=list, max_length=60)


class SystemDesignUpdate(SystemDesignCreate):
    pass


class SystemDesignRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    prompt: str
    nodes: list[Any]
    edges: list[Any]
    notes: str
    checklist: list[Any]
    feedback: list[str] = []
    coverage_score: float = 0
    updated_at: Any = None
    created_at: Any = None


class RoadmapTask(BaseModel):
    id: str
    title: str
    detail: str
    link: str
    minutes: int = 30


class RoadmapWeek(BaseModel):
    week: int
    focus: str
    tasks: list[RoadmapTask]


class RoadmapResponse(BaseModel):
    basis: list[str]
    weak_skills: list[str]
    weeks: list[RoadmapWeek]
    completed_task_ids: list[str]
    total_tasks: int
    completed_count: int


class RoadmapProgressUpdate(BaseModel):
    completed_task_ids: list[str] = Field(default_factory=list, max_length=500)
