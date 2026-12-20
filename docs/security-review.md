# Security review BookNest (ЛР 9)

Проверка проведена по коду ветки `lab-9/auth`. Ссылки — `файл:строка`.

| # | Пункт | Статус | Где / как проверено |
|---|---|---|---|
| 1 | Пароли хранятся только как bcrypt-хеш | ✅ | `api/app/core/security.py:11` — `CryptContext(schemes=["bcrypt"])`, `:19` `hash_password`; в seed — хеши `$2b$12$…` |
| 2 | Хеш пароля не покидает сервер | ✅ | `api/app/schemas/auth.py:44` — `UserRead` без `password_hash`; тест `test_register_login_and_me_without_hash` |
| 3 | `SECRET_KEY` только из окружения, без значения по умолчанию | ✅ | `api/app/config.py:16` — `secret_key: SecretStr` без default: без переменной приложение не запускается; `.env` в `.gitignore`, в репозитории только `.env.example` |
| 4 | JWT: HS256, в payload только `sub`, `role`, `type`, `iat`, `exp`; access 15–30 мин, refresh ≤ 7 дней | ✅ | `security.py:38`; ограничения сроков — `config.py:18–19` (`ge`/`le`); тест `test_token_payload_and_refresh` проверяет набор полей и срок |
| 5 | Refresh-токен нельзя использовать как access и наоборот | ✅ | `security.py:53` — проверка `type`; `:49` — обязательные поля; тест: access в `/auth/refresh` → 401 |
| 6 | Одинаковый ответ при любой неудаче входа, без перебора e-mail по времени | ✅ | `api/app/services/auth.py:10, 44–45`; для несуществующего e-mail всё равно выполняется bcrypt по `DUMMY_HASH` (`security.py:12, 25`); тест `test_same_message_for_any_login_failure` |
| 7 | Политика паролей: ≥ 8 символов, буквы и цифры | ✅ | `schemas/auth.py:21, 26`; тест `test_password_rules` (3 слабых пароля → 422) |
| 8 | Изменение каталога — только `librarian`: 401 без токена, 403 без прав | ✅ | `api/app/dependencies.py:52` `get_current_user`, `:61` `require_role`; `routers/books.py`, `routers/authors.py` — `dependencies=LIBRARIAN_ONLY`; матрица прав ниже |
| 9 | Проверка владения объектом: чужая выдача — 404, а не 403 | ✅ | `dependencies.py:73–76` `get_owned_loan`; тест `test_foreign_loan_is_404_for_member` |
| 10 | Нет SQL-инъекций | ✅ | все запросы — выражения SQLAlchemy с параметрами; единственный `text()` (`repositories/loans.py:46`) использует `:limit`/`:offset`; поиск `ILIKE` строится через `.ilike(pattern)` с привязкой параметра |
| 11 | CORS — явный список источников | ✅ | `api/app/main.py:25–26` `allow_origins=settings.cors_origins` из окружения; тест `test_cors_allows_only_listed_origins`; воспроизведение ошибки ниже |
| 12 | Заголовки безопасности | ✅ | `api/app/core/headers.py`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy`; тест `test_security_headers` |
| 13 | Наружу — только `response_model`, служебные поля скрыты | ✅ | у всех эндпоинтов `response_model`; `test_read_hides_internal_fields` |
| 14 | Ответы об ошибках без трассировок и без эха входных данных | ✅ | `api/app/core/errors.py:53–56` — из 422 убраны `input` и `ctx`; бизнес-ошибки — `{"detail": "…"}`; `401` с `WWW-Authenticate: Bearer` (`:39`) |
| 15 | Клиент: токен добавляется в одном месте, нет `innerHTML` | ✅ | `web/src/shared/api/client.ts:92–103` `buildInit` — единственное место с `Authorization`; `dangerouslySetInnerHTML`/`innerHTML` в `web/src` — 0 вхождений |

## Найденные и исправленные дефекты

| Дефект | Как найден | Исправление |
|---|---|---|
| По времени ответа можно было отличить «нет такого e-mail» (без bcrypt, ~1 мс) от «неверный пароль» (~300 мс) | замер входа с несуществующим e-mail | `verify_password` при отсутствии пользователя проверяет пароль по фиктивному хешу (`security.py:23–26`) |
| Клиент стирал токены при отменённом запросе `/auth/me` (двойной запуск эффекта в `StrictMode`) — после перезагрузки страницы любая выдача получала 401 | сквозной прогон: `POST /loans -> 401` в журнале API | токены удаляются только при ответе 401 (`web/src/features/auth/AuthProvider.tsx`) |
| Ответ 422 возвращал поле `input` — эхо присланных данных | разбор ответа в ЛР 7 | централизованный обработчик отдаёт только `type`, `loc`, `msg` |
| Роль в схеме называлась `reader`, а по требованиям — `member` | сверка с постановкой | миграция `0004` с преобразованием данных и обратимым `downgrade` |

## Ошибка CORS: воспроизведение и устранение

Страница с другого источника (`http://localhost:8090`) запрашивает API напрямую:

```
origin http://localhost:8090 not in list -> TypeError: Failed to fetch
Access to fetch at 'http://localhost:8000/api/v1/books?size=1' from origin 'http://localhost:8090' has been blocked by CORS policy:
No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

После добавления источника в `BOOKNEST_CORS_ORIGINS='["http://localhost:5173","http://localhost:8090"]'` — `status 200`. Клиент BookNest в разработке ходит через dev-proxy Vite (`/api` → `API_PROXY_TARGET`), поэтому запросы для браузера идут с того же источника и CORS не нужен.

## Права по ролям

Получено скриптом `api/scripts/permission_matrix.py` на базе после `alembic upgrade head` и `db/seed.sql`:

| Операция | гость | member | librarian |
|---|---|---|---|
| `GET /books` | 200 | 200 | 200 |
| `POST /books` | 401 | 403 | 201 |
| `PATCH /books/{id}` | 401 | 403 | 200 |
| `POST /loans (на себя)` | 401 | 201 | 422 |
| `GET /loans/{чужая}` | 401 | 404 | 200 |
| `GET /reports/overdue-loans` | 401 | 403 | 200 |
| `DELETE /books/{id}` | 401 | 403 | 204 |

Библиотекарь без указания читателя получает 422 на поле `user_id`: он оформляет выдачу на кого-то, а не на себя.
