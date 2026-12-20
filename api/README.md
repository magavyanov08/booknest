# BookNest API

REST API книжного клуба на FastAPI: книги, авторы, выдачи. Хранилище — PostgreSQL через SQLAlchemy 2, схема — миграциями Alembic.

## Запуск

```bash
cd api
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env              # строка подключения BOOKNEST_DATABASE_URL
createdb booknest
alembic upgrade head
psql -d booknest -f ../db/seed.sql
uvicorn app.main:app --reload
```

- Swagger UI: http://localhost:8000/docs
- OpenAPI: http://localhost:8000/openapi.json (экспорт лежит в `openapi.json`)
- Проверка: http://localhost:8000/health

Настройки читаются из переменных окружения с префиксом `BOOKNEST_` (или файла `.env`), например `BOOKNEST_CORS_ORIGINS='["http://localhost:5173"]'`.

## Проверки

```bash
ruff check . && ruff format --check .
pytest
```

Тесты создают отдельную базу `booknest_test`, применяют миграции и `db/seed.sql`; каждый тест выполняется в транзакции, которая откатывается. Адреса задаются `BOOKNEST_TEST_ADMIN_URL` и `BOOKNEST_TEST_DATABASE_URL`.

## Структура

```
app/
  main.py            сборка приложения
  config.py          настройки pydantic-settings, строка подключения из окружения
  db.py              engine, фабрика сессий, зависимость get_db (одна сессия на запрос)
  models/            SQLAlchemy-модели: catalog (authors, genres, books, book_genres), people (users, profiles, loans)
  repositories/      SQL — только здесь
  services/          правила предметной области: уникальность ISBN, «доступно ≤ всего», выдача в транзакции
  routers/           HTTP: books, authors, loans, health
  dependencies.py    сервисы и фильтры как зависимости
  core/              errors, logging, pagination
  schemas/           Create / Update / Read, Page[T]
migrations/          Alembic: 0001 схема, 0002 индексы поиска, 0003 представление overdue_loans
scripts/             n_plus_one.py (подсчёт SQL), concurrent_loans.py (10 одновременных выдач)
tests/               pytest на PostgreSQL
```

Коллекция запросов для Postman / Thunder Client — `booknest.postman_collection.json`.
