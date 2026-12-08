from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.profile import UserProfile
from app.models.user import User
from app.schemas.profile import ProfileRead, ProfileUpdate
from app.utils.deps import get_current_user

router = APIRouter(prefix="/profile", tags=["Profile"])


def _get_or_create_profile(db: Session, user: User) -> UserProfile:
    profile = user.profile
    if profile is None:
        profile = UserProfile(user_id=user.id, skills=[])
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("", response_model=ProfileRead)
def read_profile(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> UserProfile:
    return _get_or_create_profile(db, current_user)


@router.put("", response_model=ProfileRead)
def update_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> UserProfile:
    profile = _get_or_create_profile(db, current_user)
    data = payload.model_dump(exclude_unset=True)

    full_name = data.pop("full_name", None)
    if full_name:
        current_user.full_name = full_name

    for field, value in data.items():
        setattr(profile, field, value)

    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile
