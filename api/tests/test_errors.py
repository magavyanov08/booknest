from fastapi.testclient import TestClient


def test_error_format_and_request_id_header(client: TestClient):
    response = client.get("/api/v1/books/999")
    body = response.json()
    assert response.status_code == 404
    assert set(body) == {"code", "message", "details", "request_id"}
    assert (body["code"], body["message"], body["details"]) == ("not_found", "Книга не найдена", [])
    assert response.headers["X-Request-ID"] == body["request_id"]


def test_incoming_request_id_is_kept(client: TestClient):
    response = client.get("/api/v1/books/999", headers={"X-Request-ID": "test-request-0001"})
    assert response.json()["request_id"] == response.headers["X-Request-ID"] == "test-request-0001"
    assert client.get("/health", headers={"X-Request-ID": "bad id!"}).headers["X-Request-ID"] != "bad id!"


def test_validation_error_lists_fields(client: TestClient):
    body = client.get("/api/v1/books", params={"size": 0, "sort": "price"}).json()
    assert body["code"] == "validation_error"
    assert {detail["field"] for detail in body["details"]} == {"size", "sort"}
    assert all(detail["location"] == "query" for detail in body["details"])


def test_unknown_route_uses_same_format(client: TestClient):
    body = client.get("/api/v1/nothing-here").json()
    assert (body["code"], body["message"]) == ("not_found", "Ресурс не найден")
