# ЛР 7. Backend на FastAPI: REST API и CRUD

Ветка `lab-7/api`, код — в папке `api/`, запуск и структура — `api/README.md`, спецификация — `docs/api-design.md`.

## Что реализовано

- Ресурсы `books` и `authors` с полным CRUD, вложенный `GET /api/v1/authors/{id}/books`, `GET /health`.
- Список книг: `q`, `genre`, `available_only`, `sort` (несколько полей), `page`, `size`; ответ — конверт `{items, total, page, size}` (`Page[T]` — дженерик Pydantic).
- Пагинация — зависимость `pagination` (`core/pagination.py`), используется в трёх эндпоинтах: книги, авторы, книги автора.
- Схемы разделены на `Create`, `Update`, `Read`; у каждого эндпоинта заданы `response_model` и `status_code`.
- Валидация — только Pydantic: `Field`, `StringConstraints`, `Literal` и три собственных валидатора (контрольная цифра ISBN, год не позже текущего, «доступно ≤ всего»).
- Коды: 201 на создание, 204 без тела на удаление, 404 на чтение/изменение/удаление отсутствующей записи, 409 на дубликат ISBN и на удаление автора с книгами, 422 на нарушение ограничений.
- Хранилище — `MemoryStore` в `app.state`, доступ через зависимости `get_store` → `get_book_repository`; в тестах подменяется через `dependency_overrides`.
- Middleware логирования: метод, путь, код и время обработки, плюс заголовок `X-Process-Time-Ms`.
- `main.py` — 39 строк; `requirements.txt` с зафиксированными версиями; экспорт `openapi.json`; `ruff check` и `ruff format --check` без замечаний, аннотации типов у всех функций (правило `ANN`).

Дополнительно: сортировка по нескольким полям с проверкой значений, единый формат ошибки через централизованные обработчики (`core/errors.py`), описания и примеры ошибок 404/409/422 в OpenAPI.

## Зачем три схемы

- `BookCreate` — все обязательные поля, без `id` и `rating`: клиент не может назначить их сам.
- `BookUpdate` — все поля необязательные; в репозиторий попадает `model_dump(exclude_unset=True)`, поэтому меняется только переданное.
- `BookRead` — то, что видит клиент: вместо `author_id` вложенный `author {id, name}`.

Без `response_model` наружу ушла бы запись хранилища целиком. Репозиторий возвращает для книги поля:

```
author, author_id, copies_available, copies_total, created_at, created_by, description,
genre, id, isbn, pages, rating, title, updated_at, year
```

`created_at`, `updated_at`, `created_by` и `author_id` — служебные; `response_model=BookRead` их отбрасывает, и тест `test_read_hides_internal_fields` это проверяет.

## Шесть сценариев в Swagger UI

| # | Запрос | Код | Скриншот |
|---|---|---|---|
| 1 | `POST /api/v1/books` — новая книга | 201 | `lab7/01-create-201.png` |
| 2 | тот же ISBN ещё раз | 409 «Книга с таким ISBN уже существует» | `lab7/02-duplicate-409.png` |
| 3 | год 3000 и доступно 5 из 2 | 422 на полях `year` и `copies_available` | `lab7/03-constraint-422.png` |
| 4 | `GET /api/v1/books/41` | 200 | `lab7/04-read-200.png` |
| 5 | `PATCH /api/v1/books/41` `{"pages": 300}` | 200, изменилось только `pages` | `lab7/05-patch-200.png` |
| 6 | `DELETE /api/v1/books/41` | 204 без тела | `lab7/06-delete-204.png` |
| 7 | `GET /api/v1/books/41` после удаления | 404 | `lab7/07-read-404.png` |

Журнал middleware во время прогона:

```
POST /api/v1/books -> 409 1.2 ms
POST /api/v1/books -> 422 2.5 ms
GET /api/v1/books/41 -> 200 1.4 ms
PATCH /api/v1/books/41 -> 200 1.8 ms
DELETE /api/v1/books/41 -> 204 2.9 ms
GET /api/v1/books/41 -> 404 0.9 ms
```

Swagger UI для скриншотов открыт со статическими файлами `swagger-ui-dist` и тем же `openapi.json` (в рабочем окружении CDN недоступен); при обычном запуске это страница `/docs`.

![Swagger UI](lab7/00-swagger.png)

## Коллекция запросов

`api/booknest.postman_collection.json` — 19 запросов (переменная `baseUrl`). Все прогнаны по порядку: каждый вернул ожидаемый код — 200, 201, 204, 404, 409, 422.

## Проверки

| Проверка | Результат |
|---|---|
| `ruff check .`, `ruff format --check .` | без замечаний |
| `pytest` | 15 тестов |
| Swagger UI | 6 сценариев + 404 после удаления |
