from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.interview import Interview
from app.models.user import User
from app.schemas.interview import (
    InterviewCreate,
    InterviewDetail,
    InterviewListResponse,
    InterviewRead,
)
from app.services import interview_service
from app.utils.deps import get_current_user
from app.utils.serializers import interview_detail_dict, interview_dict

router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.post("", response_model=InterviewDetail, status_code=status.HTTP_201_CREATED)
def create_interview(
    payload: InterviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = interview_service.create_interview(db, current_user.id, payload)
    fresh = interview_service.get_owned_interview(db, current_user.id, interview.id, detail=True)
    return interview_detail_dict(fresh)


@router.get("", response_model=InterviewListResponse)
def list_interviews(
    status_filter: str | None = Query(default=None, alias="status", pattern="^(pending|in_progress|completed|cancelled)$"),
    job_role: str | None = Query(default=None),
    interview_type: str | None = Query(default=None, pattern="^(technical|hr|behavioral|mixed)$"),
    search: str | None = Query(default=None, max_length=120),
    sort: str = Query(default="newest", pattern="^(newest|oldest|score_high|score_low)$"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> InterviewListResponse:
    items, total = interview_service.list_interviews(
        db,
        current_user.id,
        status_filter=status_filter,
        job_role=job_role,
        interview_type=interview_type,
        search=search,
        sort=sort,
        limit=limit,
        offset=offset,
    )
    return InterviewListResponse(
        items=[InterviewRead.model_validate(interview_dict(item)) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{interview_id}", response_model=InterviewDetail)
def get_interview(
    interview_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = interview_service.get_owned_interview(db, current_user.id, interview_id, detail=True)
    return interview_detail_dict(interview)


@router.post("/{interview_id}/start", response_model=InterviewDetail)
def start_interview(
    interview_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = interview_service.get_owned_interview(db, current_user.id, interview_id)
    interview_service.start_interview(db, interview)
    fresh = interview_service.get_owned_interview(db, current_user.id, interview_id, detail=True)
    return interview_detail_dict(fresh)


@router.post("/{interview_id}/end", response_model=InterviewDetail)
async def end_interview(
    interview_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    interview = interview_service.get_owned_interview(db, current_user.id, interview_id, detail=True)
    await interview_service.end_interview(db, interview)
    fresh = interview_service.get_owned_interview(db, current_user.id, interview_id, detail=True)
    return interview_detail_dict(fresh)


@router.delete("/{interview_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interview(
    interview_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    interview: Interview = interview_service.get_owned_interview(db, current_user.id, interview_id)
    db.delete(interview)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_user_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    interviews = list(
        db.execute(select(Interview).where(Interview.user_id == current_user.id)).scalars().all()
    )
    for interview in interviews:
        db.delete(interview)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
