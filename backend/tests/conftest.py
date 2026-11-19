
import pytest

from tests.fixtures.database import (
    TestingSessionLocal,
    create_test_database,
    drop_test_database,
)


@pytest.fixture
def db_session():
    create_test_database()

    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()
        drop_test_database()
