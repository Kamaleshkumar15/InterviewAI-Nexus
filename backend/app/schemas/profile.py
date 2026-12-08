from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.auth import UserRead


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=32)
    education: str | None = Field(default=None, max_length=255)
    current_role: str | None = Field(default=None, max_length=120)
    experience_level: str | None = Field(default=None, max_length=50)
    years_experience: int | None = Field(default=None, ge=0, le=60)
    bio: str | None = Field(default=None, max_length=2000)
    avatar_url: str | None = Field(default=None, max_length=500)
    skills: list[str] | None = None

    @field_validator("skills")
    @classmethod
    def clean_skills(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        cleaned: list[str] = []
        for skill in value:
            item = skill.strip()
            if item and item.lower() not in {existing.lower() for existing in cleaned}:
                cleaned.append(item[:60])
        return cleaned[:30]


class ProfileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    phone: str | None
    education: str | None
    current_role: str | None
    experience_level: str | None
    years_experience: int | None
    bio: str | None
    avatar_url: str | None
    skills: list[str]
    updated_at: datetime
    user: UserRead
