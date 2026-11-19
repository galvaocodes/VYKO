
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.user import User
from app.repositories.user_repository import (
    create_user,
    get_user_by_email,
)


def register_user(
    db: Session,
    name: str,
    email: str,
    password: str,
) -> User:
    name = name.strip()
    email = email.strip().lower()

    existing_user = get_user_by_email(db, email)

    if existing_user:
        raise ValueError("Este e-mail já está cadastrado.")

    hashed_password = hash_password(password)

    return create_user(
        db=db,
        name=name,
        email=email,
        hashed_password=hashed_password,
    )


def authenticate_user(
    db: Session,
    email: str,
    password: str,
) -> User | None:
    email = email.strip().lower()

    user = get_user_by_email(db, email)

    if not user:
        return None

    if not verify_password(password, user.hashed_password):
        return None

    return user
