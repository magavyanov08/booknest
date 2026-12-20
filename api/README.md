# BookNest API (ЛР 7)

REST API книжного клуба на FastAPI: книги и авторы, данные в памяти (загружаются из `app/data/seed.json` при старте).

## Запуск

```bash
cd api
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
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

## Структура

```
app/
  main.py            сборка приложения (39 строк)
  config.py          настройки pydantic-settings
  dependencies.py    хранилище, репозитории, фильтры книг как зависимости
  core/              errors (единый формат ошибок), logging (middleware), pagination (зависимость)
  schemas/           book, author, common: Create / Update / Read, Page[T]
  repositories/      memory.py — репозитории книг и авторов в памяти
  routers/           books, authors, health
tests/               pytest, хранилище подменяется через dependency_overrides
```

Коллекция запросов для Postman / Thunder Client — `booknest.postman_collection.json` (19 запросов, все коды из таблицы `docs/api-design.md`).
