
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.user import User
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
