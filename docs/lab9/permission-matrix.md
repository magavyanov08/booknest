| Операция | гость | member | librarian |
|---|---|---|---|
| `GET /books` | 200 | 200 | 200 |
| `POST /books` | 401 | 403 | 201 |
| `PATCH /books/{id}` | 401 | 403 | 200 |
| `POST /loans (на себя)` | 401 | 201 | 422 |
| `GET /loans/{чужая}` | 401 | 404 | 200 |
| `GET /reports/overdue-loans` | 401 | 403 | 200 |
| `DELETE /books/{id}` | 401 | 403 | 204 |
