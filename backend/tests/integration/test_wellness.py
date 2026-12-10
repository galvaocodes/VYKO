from fastapi.testclient import TestClient

from app.core.security import create_access_token, hash_password
from app.database.session import get_db
from app.main import app
from app.models.user import User


def test_wellness_sync_is_private_and_protects_concurrent_updates_and_resets(db_session):
    first = User(name="First", email="first-wellness@example.com", hashed_password=hash_password("test-only-password"))
    second = User(name="Second", email="second-wellness@example.com", hashed_password="unused")
    db_session.add_all([first, second])
    db_session.commit()
    owner = {"Authorization": f"Bearer {create_access_token(subject=str(first.id))}"}
    other = {"Authorization": f"Bearer {create_access_token(subject=str(second.id))}"}

    def database():
        try:
            yield db_session
        finally:
            db_session.rollback()

    app.dependency_overrides[get_db] = database
    try:
        with TestClient(app) as client:
            training = f"/wellness/{first.id}/training"
            nutrition = f"/wellness/{first.id}/nutrition"
            other_training = f"/wellness/{second.id}/training"

            def write(url, headers, generation, *changes):
                return client.patch(url, headers=headers, json={"generation": generation, "changes": list(changes)})

            assert client.get(training).status_code == 401
            created = write(training, owner, 0,
                            {"key": "plan:p1", "expected": 0, "value": {"id": "p1", "name": "Treino A"}},
                            {"key": "exercise:p1:e1", "expected": 0, "value": {"id": "e1", "photo": "test-photo"}})
            assert created.status_code == 200
            assert created.headers["cache-control"] == "private, no-store"
            rev = created.json()["records"][0]["revision"]
            first_view = client.get(training, headers=owner).json()
            assert first_view["generation"] == 0
            assert [row["key"] for row in first_view["records"]] == ["plan:p1", "exercise:p1:e1"]
            assert client.get(training, headers=other).status_code == 404
            assert not client.get(other_training, headers=other).json()["records"]

            assert write(nutrition, owner, 0, {"key": "weight:2026-12-10", "expected": 0, "value": 72.5}).status_code == 200
            assert write(training, other, 0, {"key": "plan:p1", "expected": 0, "value": {"name": "Outra conta"}}).status_code == 404
            assert write(other_training, other, 0, {"key": "plan:p1", "expected": 0, "value": {"name": "Outra conta"}}).status_code == 200
            assert write(training, owner, 0, {"key": "plan:p1", "expected": rev, "value": {"name": "Editado"}}).status_code == 200
            stale = write(training, owner, 0,
                          {"key": "plan:p1", "expected": rev, "value": {"name": "Mudança antiga"}},
                          {"key": "plan:p2", "expected": 0, "value": {"name": "Não salvar parcialmente"}})
            assert stale.status_code == 409
            delta = client.get(training, params={"after": first_view["cursor"]}, headers=owner).json()
            assert [row["value"] for row in delta["records"]] == [{"name": "Editado"}]

            edited_revision = delta["records"][0]["revision"]
            deleted = write(training, owner, 0, {"key": "plan:p1", "expected": edited_revision, "value": None})
            assert deleted.status_code == 200
            assert client.get(training, params={"after": delta["cursor"]}, headers=owner).json()["records"][0]["value"] is None

            reset = client.post("/profile/reset-workspace", headers=owner, json={"current_password": "test-only-password"})
            assert reset.status_code == 204
            assert client.get(training, headers=owner).json() == {"generation": 1, "cursor": 0, "more": False, "records": []}
            assert client.get(nutrition, headers=owner).json()["records"] == []
            assert client.get(other_training, headers=other).json()["records"][0]["value"] == {"name": "Outra conta"}
            assert write(training, owner, 0, {"key": "plan:p1", "expected": 0, "value": {"name": "Cópia antiga"}}).status_code == 409
    finally:
        app.dependency_overrides.pop(get_db)
