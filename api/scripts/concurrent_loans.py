import json
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/api/v1"


def call(method: str, path: str, body: dict[str, object] | None = None) -> tuple[int, dict[str, object]]:
    data = None if body is None else json.dumps(body).encode()
    request = Request(f"{BASE}{path}", data=data, method=method, headers={"Content-Type": "application/json"})
    try:
        with urlopen(request) as response:
            return response.status, json.loads(response.read() or b"{}")
    except HTTPError as error:
        return error.code, json.loads(error.read() or b"{}")


status, book = call(
    "POST",
    "/books",
    {
        "title": "Единственный экземпляр",
        "isbn": "9785170000029",
        "year": 2020,
        "genre": "classic",
        "author_id": 1,
        "pages": 100,
        "copies_total": 1,
        "copies_available": 1,
    },
)
print("Книга создана:", status, book["id"])
due = (date.today() + timedelta(days=14)).isoformat()

with ThreadPoolExecutor(max_workers=10) as pool:
    results = list(
        pool.map(
            lambda user: call("POST", "/loans", {"book_id": book["id"], "user_id": user, "due_at": due}), range(1, 11)
        )
    )

print("Ответы 10 одновременных выдач:", dict(Counter(code for code, _ in results)))
print("Сообщения 409:", {body.get("detail") for code, body in results if code == 409})
print("Свободных экземпляров после:", call("GET", f"/books/{book['id']}")[1]["copies_available"])
