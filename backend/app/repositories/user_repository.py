
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


def get_user_by_email(db: Session, email: str) -> User | None:
    statement = select(User).where(User.email == email)
    return db.scalar(statement)


def get_user_by_id(db: Session, user_id) -> User | None:
    return db.get(User, user_id)


def create_user(
    db: Session,
    name: str,
    email: str,
    hashed_password: str,
) -> User:
    user = User(
        name=name,
        email=email,
        hashed_password=hashed_password,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def update_user(db: Session, user: User) -> User:
    db.commit()
    db.refresh(user)

    return user
