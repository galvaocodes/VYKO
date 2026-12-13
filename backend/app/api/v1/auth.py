
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.core.security import create_access_token
from app.database.session import get_db
from app.models.user import User
from app.schemas.auth import (
    UserRegister,
    UserResponse,
    TokenResponse,
)
from app.services.auth_service import register_user, authenticate_user


router = APIRouter(prefix="/auth", tags=["Authentication"])


def public_user(user: User) -> UserResponse:
    return UserResponse(id=str(user.id), name=user.name, email=user.email, is_active=user.is_active)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(data: UserRegister, db: Session = Depends(get_db)):
    try:
        user = register_user(
            db=db,
            name=data.name,
            email=data.email,
            password=data.password,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        )

    return public_user(user)


@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = authenticate_user(
        db=db,
        email=form_data.username,
        password=form_data.password,
    )

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos.",
        )

    token = create_access_token(subject=str(user.id))

    return TokenResponse(access_token=token, user=public_user(user))


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return public_user(current_user)
