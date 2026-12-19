from fastapi.testclient import TestClient


def test_health(client: TestClient):
    assert client.get("/health").json() == {"status": "ok"}


def test_list_envelope_filters_and_pagination(client: TestClient):
    response = client.get("/api/v1/books", params={"genre": "classic", "size": 5, "page": 2})
    body = response.json()
    assert response.status_code == 200
    assert (body["total"], body["page"], body["size"], len(body["items"])) == (12, 2, 5, 5)
    assert all("classic" in item["genres"] for item in body["items"])


def test_search_by_author_and_available_only(client: TestClient):
    body = client.get("/api/v1/books", params={"q": "кристи", "available_only": True}).json()
    assert body["total"] == 5
    assert all(item["author"]["name"] == "Агата Кристи" and item["copies_available"] > 0 for item in body["items"])


def test_sort_by_several_fields(client: TestClient):
    items = client.get("/api/v1/books", params=[("sort", "-year"), ("sort", "title"), ("size", 3)]).json()["items"]
    assert [item["year"] for item in items] == sorted((item["year"] for item in items), reverse=True)
    assert client.get("/api/v1/books", params={"sort": "price"}).status_code == 422


def test_read_hides_internal_fields(client: TestClient):
    book = client.get("/api/v1/books/1").json()
    assert book["author"] == {"id": 1, "name": "Фёдор Достоевский"}
    assert book["genres"] == ["classic", "detective"]
    assert not {"created_at", "updated_at", "created_by", "author_id"} & book.keys()


def test_get_missing_book_is_404(client: TestClient):
    response = client.get("/api/v1/books/999")
    assert response.status_code == 404
    assert response.json() == {"detail": "Книга не найдена"}


def test_create_returns_201_and_location_of_record(client: TestClient, new_book: dict[str, object]):
    response = client.post("/api/v1/books", json=new_book)
    assert response.status_code == 201
    created = response.json()
    assert client.get(f"/api/v1/books/{created['id']}").json() == created


def test_duplicate_isbn_is_409(client: TestClient, new_book: dict[str, object]):
    client.post("/api/v1/books", json=new_book)
    response = client.post("/api/v1/books", json={**new_book, "title": "Другая"})
    assert response.status_code == 409
    assert response.json()["detail"] == "Книга с таким ISBN уже существует"


def test_constraints_are_422_on_fields(client: TestClient, new_book: dict[str, object]):
    response = client.post(
        "/api/v1/books", json={**new_book, "isbn": "9785170000013", "copies_available": 5, "author_id": 999}
    )
    assert response.status_code == 422
    fields = {issue["loc"][-1]: issue["msg"] for issue in response.json()["detail"]}
    assert fields == {
        "isbn": "Неверная контрольная цифра ISBN",
        "copies_available": "Доступных экземпляров не может быть больше, чем всего",
    }
    missing_author = client.post("/api/v1/books", json={**new_book, "author_id": 999})
    assert missing_author.json()["detail"][0]["loc"] == ["body", "author_id"]


def test_patch_changes_only_sent_fields(client: TestClient):
    before = client.get("/api/v1/books/1").json()
    after = client.patch("/api/v1/books/1", json={"pages": 500}).json()
    assert after == {**before, "pages": 500}


def test_patch_checks_cross_field_rule_against_stored_values(client: TestClient):
    response = client.patch("/api/v1/books/1", json={"copies_available": 99})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "copies_available"]


def test_delete_is_204_without_body_then_404(client: TestClient, new_book: dict[str, object]):
    book_id = client.post("/api/v1/books", json=new_book).json()["id"]
    response = client.delete(f"/api/v1/books/{book_id}")
    assert response.status_code == 204
    assert response.content == b""
    assert client.delete(f"/api/v1/books/{book_id}").status_code == 404
    assert client.patch(f"/api/v1/books/{book_id}", json={"pages": 1}).status_code == 404


def test_book_with_loans_cannot_be_deleted(client: TestClient):
    assert client.delete("/api/v1/books/19").status_code == 409


def test_patch_changes_primary_genre(client: TestClient):
    book = client.patch("/api/v1/books/1", json={"genre": "detective"}).json()
    assert (book["genre"], book["genres"]) == ("detective", ["detective", "classic"])
