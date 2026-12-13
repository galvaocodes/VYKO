
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import update

from app.main import app
from app.database.session import get_db
from app.models.user import User


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def test_register_endpoint(client):
    response = client.post(
        "/auth/register",
        json={
            "name": "Usuário de Teste",
            "email": "api@vyko.com",
            "password": "SenhaTeste123",
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Usuário de Teste"
    assert response.json()["email"] == "api@vyko.com"
    assert "hashed_password" not in response.json()


def test_login_endpoint(client):
    registered = client.post(
        "/auth/register",
        json={
            "name": "Usuário de Teste",
            "email": "login@vyko.com",
            "password": "SenhaTeste123",
        },
    )

    response = client.post(
        "/auth/login",
        data={
            "username": "login@vyko.com",
            "password": "SenhaTeste123",
        },
    )

    assert response.status_code == 200
    assert "access_token" in response.json()
    assert response.json()["token_type"] == "bearer"
    assert response.json()["user"] == registered.json()


def test_inactive_user_cannot_log_in(client, db_session):
    email = "inactive@vyko.com"
    password = "SenhaTeste123"
    client.post("/auth/register", json={"name": "Conta inativa", "email": email, "password": password})
    db_session.execute(update(User).where(User.email == email).values(is_active=False))
    db_session.commit()

    response = client.post("/auth/login", data={"username": email, "password": password})

    assert response.status_code == 401


def test_readiness_checks_database_without_a_session(client):
    response = client.get("/health/ready")

    assert response.status_code == 200
    assert response.json() == {"status": "ready"}
    assert response.headers["cache-control"] == "no-store"


def test_authenticated_user_endpoint(client):
    client.post(
        "/auth/register",
        json={
            "name": "Usuário de Teste",
            "email": "me@vyko.com",
            "password": "SenhaTeste123",
        },
    )

    login_response = client.post(
        "/auth/login",
        data={
            "username": "me@vyko.com",
            "password": "SenhaTeste123",
        },
    )

    token = login_response.json()["access_token"]

    response = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["email"] == "me@vyko.com"
    assert response.json()["name"] == "Usuário de Teste"


def test_authenticated_user_without_token(client):
    response = client.get("/auth/me")

    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"


def test_authenticated_user_with_invalid_token(client):
    response = client.get(
        "/auth/me",
        headers={"Authorization": "Bearer token_invalido"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Não foi possível validar suas credenciais."
    )
