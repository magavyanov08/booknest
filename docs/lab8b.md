# ЛР 8, часть B. SQLAlchemy, Alembic и API на PostgreSQL

Ветка `lab-8b/orm` (от `lab-8a/schema`). Код — `api/`, запуск — `api/README.md`.

## Воспроизводимость с нуля

```bash
dropdb --if-exists booknest && createdb booknest
cd api && alembic upgrade head
psql -d booknest -f ../db/seed.sql
uvicorn app.main:app
```

`Base.metadata.create_all()` в коде нет — схема создаётся только миграциями.

| Ревизия | Что делает |
|---|---|
| `0001_initial_schema` | 7 таблиц со всеми ограничениями части A (автогенерация по моделям, проверена вручную) |
| `0002_search_indexes` | расширение `pg_trgm`, индексы `books_year_title_idx` и `books_title_trgm_idx` |
| `0003_overdue_loans_view` | представление `overdue_loans` для отчёта о просрочке (дополнительное задание) |

Откат и повторное применение (`docs/lab8/migrations.txt`):

```
alembic downgrade -1   0003 -> 0002
alembic downgrade -1   0002 -> 0001
alembic upgrade head   0001 -> 0002 -> 0003
alembic check          No new upgrade operations detected.
```

Сравнение со схемой части A: `pg_dump -s` двух баз (созданной `db/schema.sql` + `db/indexes.sql` и созданной миграциями) отличается только таблицей `alembic_version` и представлением `overdue_loans`. Имена ограничений совпадают — у `MetaData` задана `naming_convention`.

## Слои

```
routers (HTTP, коды)  →  services (правила)  →  repositories (SQL)  →  models
```

- В роутерах нет ни SQL, ни проверок — только вызов сервиса.
- Правила предметной области — в `services/`: уникальность ISBN (409), существование автора (422 на поле), «доступно ≤ всего» с учётом сохранённых значений, запрет удаления автора с книгами и книги с историей выдач (409), выдача и возврат.
- SQL — только в `repositories/`. Фильтрация (`ILIKE`, `EXISTS` по жанрам), сортировка (`ORDER BY … NULLS LAST`), подсчёт `total` и `LIMIT/OFFSET` выполняются в PostgreSQL.
- Сессия — зависимость `get_db`, одна на запрос, `expire_on_commit=False`; сессий на уровне модуля нет.
- Строка подключения — `BOOKNEST_DATABASE_URL` из окружения или `.env` (`pydantic-settings`), в репозитории только `.env.example`.

Контракт ЛР 7 сохранён: те же пути, параметры, конверт и коды; коллекция запросов прогнана заново — все 24 запроса вернули ожидаемый код. Добавлено поле `genres` (все жанры книги через M:N) и ресурс `loans`.

## N+1

У всех связей в моделях `lazy="raise_on_sql"`: случайная ленивая загрузка вызывает ошибку, а не тихий запрос. В репозитории книги загружаются с `selectinload(Book.author)` и `selectinload(Book.genre_links).selectinload(BookGenre.genre)`.

`scripts/n_plus_one.py` считает SQL-запросы при выводе 20 книг с автором и жанрами (полный лог — `docs/lab8/n-plus-one.txt`):

| Вариант | SQL-запросов |
|---|---|
| ленивые загрузки (`lazyload`) | **31**: список + 5 авторов + 20 запросов связей жанров + 5 жанров |
| репозиторий (`selectinload`) | **5**: `count`, список, авторы `IN (…)`, связи `IN (…)`, жанры `IN (…)` — независимо от размера страницы |

## Выдача в транзакции

`POST /api/v1/loans` (`LoanService.issue`):

1. `SELECT … FROM books WHERE id = :id FOR UPDATE` — строка книги блокируется до конца транзакции;
2. проверки: книга и читатель существуют (иначе 422 на поле), есть свободный экземпляр (иначе **409**), у читателя нет этой книги на руках (иначе **409**);
3. `copies_available - 1` и вставка выдачи, `COMMIT`; при любой ошибке — `ROLLBACK`.

Возврат (`PATCH /api/v1/loans/{id}`) блокирует выдачу и книгу и возвращает экземпляр; повторный возврат — 409.

Проверка гонки — `scripts/concurrent_loans.py`: книга с одним экземпляром, 10 одновременных запросов на выдачу к uvicorn с 4 процессами (`docs/lab8/concurrent-loans.txt`):

```
Ответы 10 одновременных выдач: {409: 9, 201: 1}
Сообщения 409: {'Свободных экземпляров этой книги нет'}
Свободных экземпляров после: 0
```

Без `FOR UPDATE` два запроса могли бы одновременно прочитать «1 свободный» — тогда сработал бы уже `CHECK (copies_available BETWEEN 0 AND copies_total)` в базе, и второй запрос получил бы 500 вместо понятного 409.

## Дополнительно

- Представление `overdue_loans` и эндпоинт `GET /api/v1/reports/overdue-loans`.
- Триграммный GIN-индекс под `ILIKE` (замер — в части A: 94 → 2 мс).

## Проверки

| Проверка | Результат |
|---|---|
| `ruff check`, `ruff format --check` | без замечаний |
| `pytest` | 23 теста на PostgreSQL 16, в том числе 409 при отсутствии экземпляров, возврат, отчёт по представлению |
| `alembic upgrade head` на пустой базе, `downgrade -1` ×2, снова `upgrade head`, `alembic check` | успешно |
| Коллекция запросов | 24 из 24 с ожидаемым кодом |

## Скриншоты

Снимки вывода из `docs/lab8/`.

| | |
|---|---|
| ![N+1](lab8/n-plus-one.png)<br>Журнал SQL: 31 → 5 запросов после `selectinload` | ![Миграции](lab8/migrations.png)<br>`alembic upgrade head`, `downgrade -1`, `check` |
| ![Параллельные выдачи](lab8/concurrent-loans.png)<br>10 одновременных выдач последнего экземпляра: 1×201, 9×409 | |
