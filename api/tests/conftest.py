import os
from collections.abc import Iterator
from pathlib import Path

import psycopg
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from app.db import get_db
from app.main import app

ROOT = Path(__file__).resolve().parents[1]
ADMIN_URL = os.environ.get("BOOKNEST_TEST_ADMIN_URL", "postgresql://postgres@localhost:5432/postgres")
TEST_DB = "booknest_test"
TEST_URL = os.environ.get("BOOKNEST_TEST_DATABASE_URL", f"postgresql+psycopg://postgres@localhost:5432/{TEST_DB}")


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    with psycopg.connect(ADMIN_URL, autocommit=True) as admin:
        admin.execute(f"DROP DATABASE IF EXISTS {TEST_DB} WITH (FORCE)")
        admin.execute(f"CREATE DATABASE {TEST_DB}")
    config = Config(str(ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(ROOT / "migrations"))
    config.attributes["database_url"] = TEST_URL
    command.upgrade(config, "head")
    seed = (ROOT.parent / "db" / "seed.sql").read_text(encoding="utf-8")
    with psycopg.connect(TEST_URL.replace("+psycopg", ""), autocommit=True) as connection:
        connection.execute(seed)
    test_engine = create_engine(TEST_URL)
    yield test_engine
    test_engine.dispose()


@pytest.fixture
def session(engine: Engine) -> Iterator[Session]:
    with engine.connect() as connection:
        transaction = connection.begin()
        test_session = Session(bind=connection, expire_on_commit=False, join_transaction_mode="create_savepoint")
        yield test_session
        test_session.close()
        transaction.rollback()


@pytest.fixture
def client(session: Session) -> Iterator[TestClient]:
    app.dependency_overrides[get_db] = lambda: session
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def new_book() -> dict[str, object]:
    return {
        "title": "Пикник на обочине",
        "isbn": "9785170000012",
        "year": 1972,
        "genre": "sci-fi",
        "author_id": 5,
        "pages": 256,
        "copies_total": 2,
        "copies_available": 1,
    }
