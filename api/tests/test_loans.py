from datetime import date, timedelta

from fastapi.testclient import TestClient


def loan(book_id: int, user_id: int, days: int = 14) -> dict[str, object]:
    return {"book_id": book_id, "user_id": user_id, "due_at": (date.today() + timedelta(days=days)).isoformat()}


def available(client: TestClient, book_id: int) -> int:
    return int(client.get(f"/api/v1/books/{book_id}").json()["copies_available"])


def test_issue_decrements_available_copies(client: TestClient):
    before = available(client, 2)
    response = client.post("/api/v1/loans", json=loan(2, 3))
    assert response.status_code == 201
    assert response.json()["book"]["title"] == "Идиот"
    assert available(client, 2) == before - 1


def test_no_free_copies_is_409_and_nothing_changes(client: TestClient, new_book: dict[str, object]):
    book_id = client.post("/api/v1/books", json={**new_book, "copies_total": 1, "copies_available": 1}).json()["id"]
    assert client.post("/api/v1/loans", json=loan(book_id, 3)).status_code == 201
    second = client.post("/api/v1/loans", json=loan(book_id, 4))
    assert second.status_code == 409
    assert second.json() == {"detail": "Свободных экземпляров этой книги нет"}
    assert available(client, book_id) == 0
    assert client.get("/api/v1/loans", params={"user_id": 4, "active": True}).json()["items"] == [] or all(
        item["book"]["id"] != book_id for item in client.get("/api/v1/loans", params={"user_id": 4}).json()["items"]
    )


def test_same_reader_cannot_hold_two_copies(client: TestClient):
    assert client.post("/api/v1/loans", json=loan(7, 5)).status_code == 201
    assert client.post("/api/v1/loans", json=loan(7, 5)).json()["detail"] == "У читателя уже есть экземпляр этой книги"


def test_loan_period_validation(client: TestClient):
    response = client.post("/api/v1/loans", json=loan(7, 5, days=90))
    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"] == "Срок выдачи не может превышать 60 дней"
    assert client.post("/api/v1/loans", json=loan(999, 5)).json()["detail"][0]["loc"] == ["body", "book_id"]


def test_return_restores_copy_and_second_return_is_409(client: TestClient):
    loan_id = client.post("/api/v1/loans", json=loan(8, 6)).json()["id"]
    before = available(client, 8)
    returned = client.patch(f"/api/v1/loans/{loan_id}", json={})
    assert returned.status_code == 200
    assert returned.json()["returned_at"] == date.today().isoformat()
    assert available(client, 8) == before + 1
    assert client.patch(f"/api/v1/loans/{loan_id}", json={}).status_code == 409


def test_overdue_report_uses_view(client: TestClient):
    body = client.get("/api/v1/reports/overdue-loans").json()
    assert body["total"] == 6
    days = [item["days_overdue"] for item in body["items"]]
    assert days == sorted(days, reverse=True)
    assert all(day > 0 for day in days)
