from datetime import date
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import select
from app.models.task import DailyPriority, Task

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.profile import (
    ProfileResponse,
    ProfileUpdate,
    PasswordUpdate,
    WorkspaceReset,
    PreferencesUpdate,
    PreferencesResponse,
)
from app.services.profile_service import (
    update_profile,
    change_password,
    update_preferences,
    reset_workspace,
)


router = APIRouter(prefix="/profile", tags=["Profile"])


@router.get("/me", response_model=ProfileResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return ProfileResponse(
        id=str(current_user.id),
        name=current_user.name,
        email=current_user.email,
        is_active=current_user.is_active,
    )


@router.patch("/me", response_model=ProfileResponse)
def edit_profile(
    data: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        user = update_profile(
            db=db,
            user=current_user,
            name=data.name,
            email=data.email,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        )

    return ProfileResponse(
        id=str(user.id),
        name=user.name,
        email=user.email,
        is_active=user.is_active,
    )


@router.patch("/password", status_code=status.HTTP_204_NO_CONTENT)
def edit_password(
    data: PasswordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        change_password(
            db=db,
            user=current_user,
            current_password=data.current_password,
            new_password=data.new_password,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )


@router.get("/preferences", response_model=PreferencesResponse)
def get_preferences(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.patch("/preferences", response_model=PreferencesResponse)
def edit_preferences(
    data: PreferencesUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = update_preferences(
        db=db,
        user=current_user,
        preferences=data.model_dump(),
    )

    return user


@router.post("/reset-workspace", status_code=status.HTTP_204_NO_CONTENT)
def clear_workspace(
    data: WorkspaceReset,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        reset_workspace(db, current_user, data.current_password)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error


class PriorityChoice(BaseModel):
    day: date
    task_id: UUID | None


@router.get("/priorities", response_model=list[PriorityChoice])
def get_priorities(
    start: date,
    end: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.scalars(select(DailyPriority).where(
        DailyPriority.user_id == current_user.id,
        DailyPriority.day.between(start, end),
    )).all()


@router.patch("/priorities", response_model=PriorityChoice)
def save_priority(
    choice: PriorityChoice,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.execute(select(User.id).where(User.id == current_user.id).with_for_update())
    if choice.task_id is not None:
        task = db.scalar(select(Task).where(
            Task.id == choice.task_id,
            Task.user_id == current_user.id,
            Task.status.in_(("pending", "in_progress")),
        ))
        if task is None:
            raise HTTPException(status_code=404, detail="Escolha uma tarefa ativa.")
    plan = db.get(DailyPriority, (current_user.id, choice.day))
    if plan is None:
        plan = DailyPriority(user_id=current_user.id, day=choice.day)
        db.add(plan)
    plan.task_id = choice.task_id
    db.commit()
    return choice
