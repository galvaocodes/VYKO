
from sqlalchemy import delete, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.finance import FinanceTransaction
from app.models.goal import Goal
from app.models.habit import Habit, HabitCompletion
from app.models.study import StudySession, StudySubject
from app.models.task import DailyPriority, Task
from app.models.user import User
from app.models.wellness import WellnessRecord, WellnessState
from app.repositories.user_repository import (
    get_user_by_email,
    update_user,
)


def update_profile(
    db: Session,
    user: User,
    name: str | None = None,
    email: str | None = None,
) -> User:
    if name is not None:
        user.name = name.strip()

    if email is not None:
        email = email.strip().lower()

        existing_user = get_user_by_email(db, email)

        if existing_user and existing_user.id != user.id:
            raise ValueError("Este e-mail já está cadastrado.")

        user.email = email

    return update_user(db, user)


def change_password(
    db: Session,
    user: User,
    current_password: str,
    new_password: str,
) -> User:
    if not verify_password(current_password, user.hashed_password):
        raise ValueError("A senha atual está incorreta.")

    user.hashed_password = hash_password(new_password)

    return update_user(db, user)


def update_preferences(
    db: Session,
    user: User,
    preferences: dict,
) -> User:
    user.notifications = preferences["notifications"]
    user.email_notifications = preferences["email_notifications"]
    user.compact_mode = preferences["compact_mode"]
    user.confirm_actions = preferences["confirm_actions"]

    return update_user(db, user)


def reset_workspace(db: Session, user: User, current_password: str) -> None:
    if not verify_password(current_password, user.hashed_password):
        raise ValueError("A senha atual está incorreta.")

    user_id = user.id
    habit_ids = select(Habit.id).where(Habit.user_id == user_id)

    try:
        db.execute(select(User.id).where(User.id == user_id).with_for_update())
        state = db.get(WellnessState, user_id)
        if state is None:
            db.add(WellnessState(user_id=user_id, generation=1, revision=0))
        else:
            state.generation += 1
            state.revision = 0
        db.execute(delete(HabitCompletion).where(HabitCompletion.habit_id.in_(habit_ids)))
        for model in (DailyPriority, StudySession, StudySubject, Habit, Task, FinanceTransaction, Goal, WellnessRecord):
            db.execute(delete(model).where(model.user_id == user_id))

        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
