from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from app.config import get_settings

NEW_USER = {"email": "New.Reader@Example.com", "password": "Reader2026", "full_name": "Новый читатель"}


def test_register_login_and_me_without_hash(client: TestClient):
    created = client.post("/api/v1/auth/register", json=NEW_USER)
    assert created.status_code == 201
    user = created.json()
    assert user["email"] == "new.reader@example.com"
    assert user["role"] == "member"
    assert "password" not in str(user)
    token = client.post("/api/v1/auth/token", data={"username": NEW_USER["email"], "password": "Reader2026"}).json()
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token['access_token']}"})
    assert me.json() == user


def test_register_duplicate_email_is_409(client: TestClient):
    assert client.post("/api/v1/auth/register", json={**NEW_USER, "email": "member3@booknest.local"}).status_code == 409


def test_password_rules(client: TestClient):
    for password in ["short1", "onlyletters", "1234567890"]:
        response = client.post("/api/v1/auth/register", json={**NEW_USER, "password": password})
        assert response.status_code == 422, password


def test_same_message_for_any_login_failure(client: TestClient):
    wrong_password = client.post("/api/v1/auth/token", data={"username": "member3@booknest.local", "password": "x1"})
    unknown_email = client.post("/api/v1/auth/token", data={"username": "ghost@booknest.local", "password": "x1"})
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json()["message"] == unknown_email.json()["message"] == "Неверный e-mail или пароль"


def test_token_payload_and_refresh(client: TestClient):
    tokens = client.post(
        "/api/v1/auth/token", data={"username": "librarian@booknest.local", "password": "BookNest2026"}
    ).json()
    settings = get_settings()
    payload = jwt.decode(tokens["access_token"], settings.secret_key.get_secret_value(), algorithms=["HS256"])
    assert set(payload) == {"sub", "role", "type", "iat", "exp"}
    assert (payload["role"], payload["type"]) == ("librarian", "access")
    assert 15 * 60 <= payload["exp"] - payload["iat"] <= 30 * 60
    refreshed = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refreshed.status_code == 200
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["access_token"]}).status_code == 401


def test_expired_and_forged_tokens_are_401(client: TestClient):
    settings = get_settings()
    past = datetime.now(UTC) - timedelta(hours=1)
    claims = {"sub": "1", "role": "librarian", "type": "access", "iat": past, "exp": past + timedelta(minutes=1)}
    expired = jwt.encode(claims, settings.secret_key.get_secret_value(), algorithm="HS256")
    forged = jwt.encode(
        {**claims, "exp": datetime.now(UTC) + timedelta(minutes=5)},
        "forged-key-of-sufficient-length-0123456789abcdef",
        algorithm="HS256",
    )
    for token in (expired, forged):
        response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 401
        assert response.headers["WWW-Authenticate"] == "Bearer"


def test_catalog_changes_need_librarian(
    client: TestClient, member: dict[str, str], librarian: dict[str, str], new_book: dict[str, object]
):
    assert client.post("/api/v1/books", json=new_book).status_code == 401
    assert client.post("/api/v1/books", json=new_book, headers=member).status_code == 403
    assert client.post("/api/v1/books", json=new_book, headers=librarian).status_code == 201
    assert client.get("/api/v1/books").status_code == 200


def test_cors_allows_only_listed_origins(client: TestClient):
    preflight = {"Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization"}
    allowed = client.options("/api/v1/books", headers={"Origin": "http://localhost:5173", **preflight})
    denied = client.options("/api/v1/books", headers={"Origin": "https://evil.example", **preflight})
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "access-control-allow-origin" not in denied.headers


def test_security_headers(client: TestClient):
    headers = client.get("/health").headers
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["x-frame-options"] == "DENY"
