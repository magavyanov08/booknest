# ЛР 11. Контейнеризация и CI

Ветка `lab-11/docker`. Инструкция — раздел «Запуск в Docker» корневого `README.md`.

## Состав

| Файл | Содержимое |
|---|---|
| `docker-compose.yml` | сервисы `db`, `api`, `web` и разовый `seed`; том `pgdata`; `depends_on: condition: service_healthy`; `restart: unless-stopped`; ротация журналов `json-file` 10 МБ × 3 |
| `api/Dockerfile` | `python:3.13-slim`; сначала `requirements.txt` и установка зависимостей, потом код — изменение кода не пересобирает слой с зависимостями; пользователь `app` (uid 10001); `HEALTHCHECK` по `/health` |
| `api/docker-entrypoint.sh` | `alembic upgrade head` → `exec uvicorn` |
| `web/Dockerfile` | multi-stage: `node:22-alpine` собирает клиент, `nginxinc/nginx-unprivileged:1.27-alpine` раздаёт `dist` (Nginx от непривилегированного пользователя, порт 8080) |
| `web/nginx.conf` | `try_files $uri $uri/ /index.html` — прямые ссылки вида `/books/42` открываются; `/api/` → `http://api:8000` (по имени сервиса); `X-Request-ID` из Nginx; заголовки безопасности и CSP; долгий кэш для `/assets/` |
| `api/.dockerignore`, `web/.dockerignore` | исключены `.git`, `.env`, `.venv`, `node_modules`, `dist`, кэши, тесты |
| `.env.example` | все переменные Compose; секретов в образах и `docker-compose.yml` нет — обязательные переменные заданы как `${VAR:?…}`, без них Compose не запускается |
| `.github/workflows/ci.yml` | CI на каждый Pull Request |

## CI

Три задания:

1. **API**: PostgreSQL 16 как service-контейнер, `ruff check`, `ruff format --check`, `pytest -q`.
2. **Web**: `npm ci`, ESLint, `tsc`, Vitest, сборка.
3. **Docker Compose** (после первых двух): `docker compose up -d --build --wait`, загрузка seed, проверки через Nginx — `/healthz`, `GET /api/v1/books` (30 книг), прямой адрес `/books/42` отдаёт `index.html`, `POST /api/v1/books` без токена → 401; затем `down` и `up` без `-v` — данные на месте; размер образов; `id` процессов `api` и `web` (не root).

## Самопроверка запуска с нуля

Задание Docker Compose в CI начинается с `docker compose down -v --remove-orphans`, поэтому каждый прогон — запуск на чистой машине без томов и образов. Прогон после доработки — зелёный, все шаги ниже взяты из его журнала.

| Проверка | Результат |
|---|---|
| `docker compose up -d --build --wait` с нуля | `db`, `api`, `web` — `healthy`, опубликован только `127.0.0.1:8080` |
| Размер образов | `booknest-web` — 74,4 МБ, `booknest-api` — 300 МБ |
| `GET /healthz` через Nginx | `ok` |
| `POST /api/v1/books` без токена | 401 |
| Прямые ссылки `/books/27` и `/books/42` | обе — 200, `text/html`: Nginx отдаёт `index.html`, дальше маршрут обрабатывает React. В демо-данных 30 книг, поэтому на скриншоте `/books/42` — страница приложения «Книга не найдена», а не ошибка Nginx 404: это и показывает, что прямая ссылка работает |
| Данные после `down` и `up` без `-v` | до: 30 книг, 20 выдач; после: 30 книг, 20 выдач |
| Пользователь процессов | `api` — uid 10001, `web` — uid 101, не root |

| | |
|---|---|
| ![docker compose ps](lab11/01-compose-ps.png)<br>`docker compose ps` | ![Размер образов](lab11/02-image-sizes.png)<br>Размер образов |
| ![Прямые ссылки и пользователи](lab11/03-direct-links-and-users.png)<br>Прямые ссылки и пользователи процессов | ![/books/42](lab11/03-books-42.png)<br>`/books/42` по прямой ссылке через Nginx |
| ![До перезапуска](lab11/04a-data-before.png)<br>Данные до перезапуска | ![После перезапуска](lab11/04b-data-after.png)<br>Данные после `down`/`up` |
| ![Зелёный CI](lab11/05-ci-green.png)<br>Зелёный CI | |
