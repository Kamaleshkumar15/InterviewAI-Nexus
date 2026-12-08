from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.enums import InterviewStatus
from app.models.user import User
from app.schemas.results import ResultRead
from app.services import interview_service
from app.utils.deps import get_current_user
from app.utils.serializers import result_dict

router = APIRouter(prefix="/results", tags=["Results"])


@router.get("/{interview_id}", response_model=ResultRead)
def get_interview_result(
    interview_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = interview_service.get_owned_interview(db, current_user.id, interview_id, detail=True)
    if interview.status != InterviewStatus.COMPLETED or interview.result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Results are not available yet. End the interview to generate a report.",
        )
    return result_dict(interview)
