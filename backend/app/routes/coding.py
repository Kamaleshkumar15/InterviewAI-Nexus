from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.studio import CodingSubmission
from app.models.user import User
from app.schemas.studio import CodingSubmissionCreate, CodingSubmissionRead
from app.utils.deps import get_current_user

router = APIRouter(prefix="/coding", tags=["Coding Studio"])


@router.post("/submissions", response_model=CodingSubmissionRead, status_code=201)
def save_submission(
    payload: CodingSubmissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CodingSubmission:
    score = round((payload.tests_passed / payload.tests_total) * 100, 1) if payload.tests_total else 0.0
    record = CodingSubmission(
        user_id=current_user.id,
        challenge_id=payload.challenge_id,
        title=payload.title,
        language=payload.language,
        code=payload.code,
        tests_passed=payload.tests_passed,
        tests_total=payload.tests_total,
        score=score,
        passed=payload.passed and score >= 100,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/submissions", response_model=list[CodingSubmissionRead])
def list_submissions(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> list[CodingSubmission]:
    return list(
        db.execute(
            select(CodingSubmission)
            .where(CodingSubmission.user_id == current_user.id)
            .order_by(CodingSubmission.created_at.desc())
            .limit(50)
        ).scalars().all()
    )


@router.get("/progress")
def coding_progress(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> dict:
    submissions = list(
        db.execute(
            select(CodingSubmission).where(CodingSubmission.user_id == current_user.id)
        ).scalars().all()
    )
    best: dict[str, float] = {}
    for item in submissions:
        best[item.challenge_id] = max(best.get(item.challenge_id, 0.0), float(item.score))
    passed = sum(1 for item in submissions if item.passed)
    return {
        "total_submissions": len(submissions),
        "passed_submissions": passed,
        "challenges_attempted": len(best),
        "best_by_challenge": best,
        "average_score": round(sum(i.score for i in submissions) / len(submissions), 1) if submissions else 0.0,
    }
