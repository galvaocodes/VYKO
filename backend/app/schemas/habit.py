from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class HabitCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str | None = None
    category: str = Field(default="Pessoal", max_length=50)


class HabitUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    category: str | None = Field(default=None, max_length=50)
    is_active: bool | None = None


class HabitResponse(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    description: str | None
    category: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class HabitCompletionResponse(BaseModel):
    id: UUID
    habit_id: UUID
    completion_date: date
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class HabitSummary(BaseModel):
    total: int
    active: int
    completed_today: int
    total_completions: int