
import pytest

from app.core.security import hash_password, verify_password
from app.services.auth_service import register_user, authenticate_user


def test_hash_password():
    password = "SenhaTeste123"

    hashed_password = hash_password(password)

    assert hashed_password != password
    assert verify_password(password, hashed_password)


def test_verify_password_with_wrong_password():
    password = "SenhaTeste123"
    wrong_password = "SenhaErrada123"

    hashed_password = hash_password(password)

    assert not verify_password(wrong_password, hashed_password)


def test_database_session(db_session):
    assert db_session is not None


def test_register_user(db_session):
    user = register_user(
        db=db_session,
        name="Usuário Teste",
        email="teste@vyko.com",
        password="SenhaTeste123",
    )

    assert user.id is not None
    assert user.name == "Usuário Teste"
    assert user.email == "teste@vyko.com"


def test_register_user_stores_hashed_password(db_session):
    password = "SenhaTeste123"

    user = register_user(
        db=db_session,
        name="Usuário Teste",
        email="senha@vyko.com",
        password=password,
    )

    assert user.hashed_password != password
    assert verify_password(password, user.hashed_password)


def test_register_user_rejects_duplicate_email(db_session):
    register_user(
        db=db_session,
        name="Primeiro Usuário",
        email="duplicado@vyko.com",
        password="SenhaTeste123",
    )

    with pytest.raises(ValueError, match="já está cadastrado"):
        register_user(
            db=db_session,
            name="Segundo Usuário",
            email="duplicado@vyko.com",
            password="OutraSenha123",
        )


def test_authenticate_user_with_correct_credentials(db_session):
    register_user(
        db=db_session,
        name="Usuário Teste",
        email="login@vyko.com",
        password="SenhaTeste123",
    )

    user = authenticate_user(
        db=db_session,
        email="login@vyko.com",
        password="SenhaTeste123",
    )

    assert user is not None
    assert user.email == "login@vyko.com"


def test_authenticate_user_with_wrong_password(db_session):
    register_user(
        db=db_session,
        name="Usuário Teste",
        email="loginerrado@vyko.com",
        password="SenhaTeste123",
    )

    user = authenticate_user(
        db=db_session,
        email="loginerrado@vyko.com",
        password="SenhaErrada123",
    )

    assert user is None
