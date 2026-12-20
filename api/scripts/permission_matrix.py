from datetime import date, timedelta

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
due = (date.today() + timedelta(days=14)).isoformat()
book = {
    "title": "Проверка прав",
    "isbn": "9785170000036",
    "year": 2024,
    "genre": "classic",
    "author_id": 1,
    "pages": 100,
    "copies_total": 3,
    "copies_available": 3,
}


def login(email: str) -> dict[str, str]:
    token = client.post("/api/v1/auth/token", data={"username": email, "password": "BookNest2026"}).json()
    return {"Authorization": f"Bearer {token['access_token']}"}


roles = {"гость": {}, "member": login("member3@booknest.local"), "librarian": login("librarian@booknest.local")}
foreign_loan = client.get("/api/v1/loans", params={"user_id": 7, "size": 1}, headers=roles["librarian"]).json()
foreign_id = foreign_loan["items"][0]["id"]

rows = []
for role, headers in roles.items():
    created = client.post("/api/v1/books", json={**book, "isbn": book["isbn"]}, headers=headers)
    target = created.json()["id"] if created.status_code == 201 else 30
    results = [
        ("GET /books", client.get("/api/v1/books", headers=headers).status_code),
        ("POST /books", created.status_code),
        (
            "PATCH /books/{id}",
            client.patch(f"/api/v1/books/{target}", json={"pages": 120}, headers=headers).status_code,
        ),
        (
            "POST /loans (на себя)",
            client.post("/api/v1/loans", json={"book_id": 3, "due_at": due}, headers=headers).status_code,
        ),
        ("GET /loans/{чужая}", client.get(f"/api/v1/loans/{foreign_id}", headers=headers).status_code),
        ("GET /reports/overdue-loans", client.get("/api/v1/reports/overdue-loans", headers=headers).status_code),
        ("DELETE /books/{id}", client.delete(f"/api/v1/books/{target}", headers=headers).status_code),
    ]
    rows.append((role, results))

operations = [name for name, _ in rows[0][1]]
print("| Операция | " + " | ".join(role for role, _ in rows) + " |")
print("|---|" + "---|" * len(rows))
for index, operation in enumerate(operations):
    print(f"| `{operation}` | " + " | ".join(str(results[index][1]) for _, results in rows) + " |")
