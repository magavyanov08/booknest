from fastapi.testclient import TestClient


def test_authors_crud(client: TestClient, librarian: dict[str, str]):
    created = client.post("/api/v1/authors", json={"name": "  лев толстой  "}, headers=librarian)
    assert created.status_code == 409
    created = client.post("/api/v1/authors", json={"name": "Кир Булычёв"}, headers=librarian)
    assert created.status_code == 201
    author_id = created.json()["id"]
    assert (
        client.patch(f"/api/v1/authors/{author_id}", json={"name": "Кир Булычев"}, headers=librarian).json()["name"]
        == "Кир Булычев"
    )
    assert client.delete(f"/api/v1/authors/{author_id}", headers=librarian).status_code == 204
    assert client.get(f"/api/v1/authors/{author_id}").status_code == 404


def test_author_books_and_delete_conflict(client: TestClient, librarian: dict[str, str]):
    books = client.get("/api/v1/authors/1/books").json()
    assert books["total"] == 6
    assert {item["author"]["name"] for item in books["items"]} == {"Фёдор Достоевский"}
    assert client.delete("/api/v1/authors/1", headers=librarian).status_code == 409
    assert client.get("/api/v1/authors/999/books").status_code == 404


def test_authors_pagination_uses_same_dependency(client: TestClient, librarian: dict[str, str]):
    body = client.get("/api/v1/authors", params={"size": 2, "page": 3}).json()
    assert (body["total"], body["page"], len(body["items"])) == (5, 3, 1)
    assert client.get("/api/v1/authors", params={"size": 0}).status_code == 422
