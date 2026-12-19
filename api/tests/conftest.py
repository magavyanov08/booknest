from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.dependencies import get_store
from app.main import app
from app.repositories.memory import MemoryStore


@pytest.fixture
def store() -> MemoryStore:
    return MemoryStore.from_seed(get_settings().seed_path)


@pytest.fixture
def client(store: MemoryStore) -> Iterator[TestClient]:
    app.dependency_overrides[get_store] = lambda: store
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
        "author_id": 9,
        "pages": 256,
        "copies_total": 2,
        "copies_available": 1,
    }
