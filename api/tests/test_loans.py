from datetime import date, timedelta

from fastapi.testclient import TestClient

MEMBER_ID = 3


def due(days: int = 14) -> str:
    return (date.today() + timedelta(days=days)).isoformat()


def available(client: TestClient, book_id: int) -> int:
    return int(client.get(f"/api/v1/books/{book_id}").json()["copies_available"])


def test_member_borrows_for_self_and_copies_decrease(client: TestClient, member: dict[str, str]):
    before = available(client, 2)
    response = client.post("/api/v1/loans", json={"book_id": 2, "due_at": due()}, headers=member)
    assert response.status_code == 201
    assert response.json()["user_id"] == MEMBER_ID
    assert available(client, 2) == before - 1


def test_member_cannot_borrow_for_someone_else(client: TestClient, member: dict[str, str]):
    response = client.post("/api/v1/loans", json={"book_id": 2, "user_id": 4, "due_at": due()}, headers=member)
    assert response.status_code == 403


def test_librarian_must_choose_reader(client: TestClient, librarian: dict[str, str]):
    response = client.post("/api/v1/loans", json={"book_id": 2, "due_at": due()}, headers=librarian)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "user_id"]


def test_no_free_copies_is_409_and_nothing_changes(
    client: TestClient, librarian: dict[str, str], new_book: dict[str, object]
):
    book = client.post("/api/v1/books", json={**new_book, "copies_total": 1, "copies_available": 1}, headers=librarian)
    book_id = book.json()["id"]
    first = client.post("/api/v1/loans", json={"book_id": book_id, "user_id": 3, "due_at": due()}, headers=librarian)
    assert first.status_code == 201
    second = client.post("/api/v1/loans", json={"book_id": book_id, "user_id": 4, "due_at": due()}, headers=librarian)
    assert second.status_code == 409
    assert second.json() == {"detail": "Свободных экземпляров этой книги нет"}
    assert available(client, book_id) == 0


def test_same_reader_cannot_hold_two_copies(client: TestClient, member: dict[str, str]):
    assert client.post("/api/v1/loans", json={"book_id": 7, "due_at": due()}, headers=member).status_code == 201
    second = client.post("/api/v1/loans", json={"book_id": 7, "due_at": due()}, headers=member)
    assert second.json()["detail"] == "У читателя уже есть экземпляр этой книги"


def test_loan_period_validation(client: TestClient, member: dict[str, str]):
    response = client.post("/api/v1/loans", json={"book_id": 7, "due_at": due(90)}, headers=member)
    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"] == "Срок выдачи не может превышать 60 дней"
    missing = client.post("/api/v1/loans", json={"book_id": 999, "due_at": due()}, headers=member)
    assert missing.json()["detail"][0]["loc"] == ["body", "book_id"]


def test_member_returns_own_loan(client: TestClient, member: dict[str, str]):
    loan_id = client.post("/api/v1/loans", json={"book_id": 8, "due_at": due()}, headers=member).json()["id"]
    before = available(client, 8)
    returned = client.patch(f"/api/v1/loans/{loan_id}", json={}, headers=member)
    assert returned.status_code == 200
    assert returned.json()["returned_at"] == date.today().isoformat()
    assert available(client, 8) == before + 1
    assert client.patch(f"/api/v1/loans/{loan_id}", json={}, headers=member).status_code == 409


def test_foreign_loan_is_404_for_member(client: TestClient, member: dict[str, str], librarian: dict[str, str]):
    foreign = client.get("/api/v1/loans", params={"user_id": 7, "size": 1}, headers=librarian).json()["items"][0]
    assert foreign["user_id"] != MEMBER_ID
    assert client.get(f"/api/v1/loans/{foreign['id']}", headers=member).status_code == 404
    assert client.patch(f"/api/v1/loans/{foreign['id']}", json={}, headers=member).status_code == 404
    assert client.get(f"/api/v1/loans/{foreign['id']}", headers=librarian).status_code == 200


def test_member_sees_only_own_loans(client: TestClient, member: dict[str, str], librarian: dict[str, str]):
    own = client.get("/api/v1/loans", params={"user_id": 7}, headers=member).json()
    assert all(item["user_id"] == MEMBER_ID for item in own["items"])
    assert client.get("/api/v1/loans", headers=librarian).json()["total"] == 20


def test_overdue_report_is_librarian_only(client: TestClient, member: dict[str, str], librarian: dict[str, str]):
    assert client.get("/api/v1/reports/overdue-loans").status_code == 401
    assert client.get("/api/v1/reports/overdue-loans", headers=member).status_code == 403
    body = client.get("/api/v1/reports/overdue-loans", headers=librarian).json()
    assert body["total"] == 6
