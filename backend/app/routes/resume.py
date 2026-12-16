from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.profile import UserProfile
from app.models.studio import ResumeAnalysis
from app.models.user import User
from app.schemas.studio import ResumeAnalyzeRequest, ResumeAnalyzeResponse, ResumeAnalysisRead
from app.services.skill_intelligence import analyze_resume_text
from app.utils.deps import get_current_user

router = APIRouter(prefix="/resume", tags=["Resume Intelligence"])


@router.post("/analyze", response_model=ResumeAnalyzeResponse, status_code=status.HTTP_201_CREATED)
def analyze_resume(
    payload: ResumeAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    result = analyze_resume_text(payload.text)
    record = ResumeAnalysis(
        user_id=current_user.id,
        filename=payload.filename,
        text=payload.text[:40000],
        skills=result["skills"],
        email=result["email"],
        phone=result["phone"],
        links=result["links"],
        sections=result["sections"],
        years_experience=result["years_experience"],
        completeness_score=result["completeness_score"],
    )
    db.add(record)

    if payload.save_to_profile:
        profile = current_user.profile
        if profile is None:
            profile = UserProfile(user_id=current_user.id, skills=[])
            db.add(profile)
        profile.skills = result["skills"][:30]
        if result["email"]:
            pass  # email lives on the user account; kept on the analysis record
        if result["years_experience"] is not None:
            profile.years_experience = result["years_experience"]

    db.commit()
    db.refresh(record)
    return {
        "id": record.id,
        "filename": record.filename,
        "skills": record.skills,
        "email": record.email,
        "phone": record.phone,
        "links": record.links,
        "sections": record.sections,
        "years_experience": record.years_experience,
        "completeness_score": record.completeness_score,
        "created_at": record.created_at,
        "suggested_questions": result["suggested_questions"],
        "word_count": result["word_count"],
    }


@router.get("/latest", response_model=ResumeAnalysisRead)
def latest_resume(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> ResumeAnalysis:
    record = db.execute(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .limit(1)
    ).scalars().first()
    if record is None:
        raise HTTPException(status_code=404, detail="No resume analysis yet. Upload a resume first.")
    return record


@router.get("/history", response_model=list[ResumeAnalysisRead])
def resume_history(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> list[ResumeAnalysis]:
    return list(
        db.execute(
            select(ResumeAnalysis)
            .where(ResumeAnalysis.user_id == current_user.id)
            .order_by(ResumeAnalysis.created_at.desc())
            .limit(20)
        ).scalars().all()
    )


@router.delete("/{analysis_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume_analysis(
    analysis_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    record = db.get(ResumeAnalysis, analysis_id)
    if record is None or record.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Resume analysis not found.")
    db.delete(record)
    db.commit()
