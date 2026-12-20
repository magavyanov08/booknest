from fastapi.testclient import TestClient


def test_authors_crud(client: TestClient):
    created = client.post("/api/v1/authors", json={"name": "  Урсула Ле Гуин  "})
    assert created.status_code == 409
    created = client.post("/api/v1/authors", json={"name": "Кир Булычёв"})
    assert created.status_code == 201
    author_id = created.json()["id"]
    assert client.patch(f"/api/v1/authors/{author_id}", json={"name": "Кир Булычев"}).json()["name"] == "Кир Булычев"
    assert client.delete(f"/api/v1/authors/{author_id}").status_code == 204
    assert client.get(f"/api/v1/authors/{author_id}").status_code == 404


def test_author_books_and_delete_conflict(client: TestClient):
    books = client.get("/api/v1/authors/2/books").json()
    assert books["total"] == 2
    assert {item["author"]["name"] for item in books["items"]} == {"Фёдор Достоевский"}
    assert client.delete("/api/v1/authors/2").status_code == 409
    assert client.get("/api/v1/authors/999/books").status_code == 404


def test_authors_pagination_uses_same_dependency(client: TestClient):
    body = client.get("/api/v1/authors", params={"size": 10, "page": 4}).json()
    assert (body["total"], body["page"], len(body["items"])) == (32, 4, 2)
    assert client.get("/api/v1/authors", params={"size": 0}).status_code == 422
