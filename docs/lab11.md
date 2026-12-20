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

В рабочем окружении, где выполнялась лабораторная, нет доступа к Docker Hub, поэтому образы собираются и проверяются в GitHub Actions. Результат — во вкладке Checks этого PR.
