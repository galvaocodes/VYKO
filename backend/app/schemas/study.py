
from datetime import date, datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class StudySubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str | None = None
    color: str = Field(default="#A18A70", max_length=20)


class StudySubjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = None
    color: str | None = Field(default=None, max_length=20)
    is_active: bool | None = None


class StudySubjectResponse(BaseModel):
    id: UUID
    user_id: UUID
    name: str
    description: str | None
    color: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StudySessionCreate(BaseModel):
    subject_id: UUID
    duration_minutes: int = Field(gt=0, le=1440)
    study_date: date | None = None
    notes: str | None = None


class StudySessionUpdate(BaseModel):
    subject_id: UUID | None = None
    duration_minutes: int | None = Field(default=None, gt=0, le=1440)
    study_date: date | None = None
    notes: str | None = None


class StudySessionResponse(BaseModel):
    id: UUID
    user_id: UUID
    subject_id: UUID
    duration_minutes: int
    study_date: date
    notes: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StudySummary(BaseModel):
    total_minutes: int
    total_hours: float
    total_sessions: int
    subjects_count: int
    today_minutes: int
    week_minutes: int
    month_minutes: int
