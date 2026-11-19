
from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


GoalStatus = Literal["pending", "in_progress", "completed", "cancelled"]


class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str | None = None
    category: str = Field(min_length=1, max_length=50)
    target_date: date | None = None


class GoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    category: str | None = Field(default=None, min_length=1, max_length=50)
    target_date: date | None = None
    progress: int | None = Field(default=None, ge=0, le=100)
    status: GoalStatus | None = None

    @model_validator(mode="after")
    def validate_completed_goal(self):
        if self.status == "completed":
            self.progress = 100
        elif self.progress == 100 and self.status is None:
            self.status = "completed"

        return self


class GoalResponse(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    description: str | None
    category: str
    progress: int
    status: GoalStatus
    target_date: date | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
