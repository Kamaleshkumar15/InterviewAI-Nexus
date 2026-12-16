from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.studio import JobAnalysis, ResumeAnalysis
from app.models.user import User
from app.schemas.studio import JobAnalysisRead, JobMatchRequest, JobMatchResponse
from app.services.skill_intelligence import extract_skills, match_job
from app.utils.deps import get_current_user

router = APIRouter(prefix="/jobs", tags=["Job Intelligence"])


def _resolve_resume_skills(db: Session, current_user: User, payload: JobMatchRequest) -> tuple[list[str], str]:
    if payload.skills:
        return list(payload.skills), "provided skills"
    if payload.resume_text:
        return extract_skills(payload.resume_text), "pasted resume"
    latest = db.execute(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .limit(1)
    ).scalars().first()
    if latest is not None:
        return list(latest.skills), "latest resume analysis"
    if current_user.profile is not None and current_user.profile.skills:
        return list(current_user.profile.skills), "profile skills"
    return [], "none found — add skills or analyze a resume"


@router.post("/match", response_model=JobMatchResponse, status_code=201)
def match_job_description(
    payload: JobMatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    resume_skills, source = _resolve_resume_skills(db, current_user, payload)
    title = payload.title
    if not title:
        for line in payload.job_description.splitlines():
            cleaned = line.strip()
            if cleaned:
                title = cleaned[:120]
                break
    result = match_job(resume_skills, payload.job_description)
    record = JobAnalysis(
        user_id=current_user.id,
        title=title,
        job_description=payload.job_description[:40000],
        match_score=result["match_score"],
        matched_skills=result["matched_skills"],
        missing_skills=result["missing_skills"],
        required_skills=result["required_skills"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {
        "id": record.id,
        "title": record.title,
        "match_score": record.match_score,
        "matched_skills": record.matched_skills,
        "missing_skills": record.missing_skills,
        "required_skills": record.required_skills,
        "created_at": record.created_at,
        "extra_skills": result["extra_skills"],
        "suggested_questions": result["suggested_questions"],
        "resume_source": source,
    }


@router.get("/history", response_model=list[JobAnalysisRead])
def job_history(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> list[JobAnalysis]:
    return list(
        db.execute(
            select(JobAnalysis)
            .where(JobAnalysis.user_id == current_user.id)
            .order_by(JobAnalysis.created_at.desc())
            .limit(20)
        ).scalars().all()
    )
