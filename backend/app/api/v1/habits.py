from datetime import date
from sqlalchemy import delete
from app.models.habit import HabitCompletion
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.habit import (
    HabitCreate,
    HabitUpdate,
    HabitResponse,
    HabitCompletionResponse,
    HabitSummary,
)
from app.services.habit_service import HabitService


router = APIRouter(
    prefix="/habits",
    tags=["Habits"],
)


@router.post(
    "",
    response_model=HabitResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_habit(
    data: HabitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    return service.create_habit(current_user.id, data)


@router.get(
    "/summary",
    response_model=HabitSummary,
)
def get_habit_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    return service.get_summary(current_user.id)


@router.get(
    "",
    response_model=list[HabitResponse],
)
def get_habits(
    active_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    return service.get_habits(current_user.id, active_only)


@router.get(
    "/{habit_id}/completions",
    response_model=list[HabitCompletionResponse],
)
def get_habit_completions(
    habit_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    return service.get_completions(habit_id, current_user.id)


@router.post(
    "/{habit_id}/complete",
    response_model=HabitCompletionResponse,
)
def complete_habit(
    habit_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    return service.complete_habit(habit_id, current_user.id)


@router.get(
    "/{habit_id}",
    response_model=HabitResponse,
)
def get_habit(
    habit_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    return service.get_habit(habit_id, current_user.id)


@router.patch(
    "/{habit_id}",
    response_model=HabitResponse,
)
def update_habit(
    habit_id: UUID,
    data: HabitUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    return service.update_habit(habit_id, current_user.id, data)


@router.delete(
    "/{habit_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_habit(
    habit_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = HabitService(db)
    service.delete_habit(habit_id, current_user.id)

@router.delete("/{habit_id}/completions/{day}", status_code=status.HTTP_204_NO_CONTENT)
def undo_completion(
    habit_id: UUID,
    day: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    HabitService(db).get_habit(habit_id, current_user.id)
    db.execute(delete(HabitCompletion).where(
        HabitCompletion.habit_id == habit_id,
        HabitCompletion.completion_date == day,
    ))
    db.commit()
