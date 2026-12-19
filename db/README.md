# База данных BookNest (ЛР 8, часть A)

PostgreSQL 16, чистый SQL без ORM.

## Запуск

```bash
createdb booknest
psql -d booknest -v ON_ERROR_STOP=1 -f db/schema.sql -f db/seed.sql -f db/indexes.sql
psql -d booknest -f db/queries.sql
psql -d booknest -f db/constraints-check.sql
```

Замер индексов — на отдельной базе с синтетическими данными:

```bash
createdb booknest_bench
psql -d booknest_bench -f db/schema.sql -f db/seed.sql -f db/bench.sql
psql -d booknest_bench -f db/explain.sql > db/plans-before.txt
psql -d booknest_bench -f db/indexes.sql
psql -d booknest_bench -f db/explain.sql > db/plans-after.txt
```

| Файл | Содержимое |
|---|---|
| `schema.sql` | DDL: 7 таблиц, ключи, ограничения, индексы под внешние ключи |
| `seed.sql` | 5 авторов, 30 книг, 5 жанров, 10 пользователей с профилями, 20 выдач (8 возвращены, 6 просрочены, 6 на руках в срок). Даты считаются от `current_date`, поэтому просрочка воспроизводится в любой день |
| `queries.sql` → `queries-output.txt` | 12 запросов и их результат |
| `constraints-check.sql` → `constraints-output.txt` | 6 заведомо некорректных операций и тексты ошибок |
| `indexes.sql`, `bench.sql`, `explain.sql`, `plans-before.txt`, `plans-after.txt` | индексы и их проверка планами |

## ER-диаграмма

```mermaid
erDiagram
    authors ||--o{ books : "пишет (1:N)"
    books ||--o{ book_genres : ""
    genres ||--o{ book_genres : "M:N"
    users ||--|| profiles : "1:1"
    users ||--o{ loans : "берёт"
    books ||--o{ loans : "выдаётся"

    authors {
        bigint id PK
        varchar name "UNIQUE lower(name)"
        smallint birth_year
        timestamptz created_at
    }
    genres {
        smallint id PK
        varchar slug UK
        varchar title UK
    }
    books {
        bigint id PK
        varchar title
        char isbn UK
        smallint year
        bigint author_id FK
        smallint pages
        smallint copies_total
        smallint copies_available
        numeric rating
        text description
        timestamptz created_at
        timestamptz updated_at
    }
    book_genres {
        bigint book_id PK,FK
        smallint genre_id PK,FK
        boolean is_primary
    }
    users {
        bigint id PK
        varchar email "UNIQUE lower(email)"
        varchar password_hash
        varchar role
        boolean is_active
        timestamptz created_at
    }
    profiles {
        bigint user_id PK,FK
        varchar full_name
        integer ticket_number UK
        varchar phone
    }
    loans {
        bigint id PK
        bigint book_id FK
        bigint user_id FK
        date issued_at
        date due_at
        date returned_at
    }
```

## Таблицы

| Таблица | Назначение | Связи |
|---|---|---|
| `authors` | авторы | 1:N с `books` |
| `genres` | справочник жанров (`slug` используется в API) | M:N с `books` через `book_genres` |
| `books` | издание и число экземпляров | N:1 `authors`, M:N `genres`, 1:N `loans` |
| `book_genres` | связка книга–жанр, составной ключ `(book_id, genre_id)`; `is_primary` — основной жанр, который API отдаёт в поле `genre` | |
| `users` | учётная запись: e-mail, хеш пароля, роль `reader` / `librarian` | 1:1 `profiles`, 1:N `loans` |
| `profiles` | данные читателя: ФИО, номер билета, телефон; ключ таблицы — `user_id`, поэтому у пользователя ровно один профиль | 1:1 `users` |
| `loans` | выдача книги читателю: даты выдачи, срока и возврата | N:1 `books`, N:1 `users` |

### Нормализация

- Жанры — отдельная таблица и связка M:N, а не строка «classic, sci-fi» в `books`.
- Имя автора хранится только в `authors`, ФИО читателя — только в `profiles`; учётные данные (`users`) отделены от анкеты (`profiles`).
- `copies_available` — счётчик свободных экземпляров. Он выводим из `loans`, но хранится намеренно: операция выдачи в ЛР 8B блокирует строку книги (`SELECT … FOR UPDATE`) и уменьшает счётчик в одной транзакции, а `CHECK (copies_available BETWEEN 0 AND copies_total)` не даёт уйти в минус при гонке. Согласованность счётчика с выдачами проверяет запрос 9 в `queries.sql` (0 строк на seed-данных).

### Поведение внешних ключей при удалении

| Внешний ключ | `ON DELETE` | Почему |
|---|---|---|
| `books.author_id → authors` | `RESTRICT` | автор не должен исчезать вместе с книгами; API отвечает 409 «у автора есть книги» |
| `book_genres.book_id → books` | `CASCADE` | связи жанров — часть книги, без книги не имеют смысла |
| `book_genres.genre_id → genres` | `RESTRICT` | нельзя удалить жанр, пока он назначен книгам |
| `profiles.user_id → users` | `CASCADE` | профиль принадлежит учётной записи (1:1) |
| `loans.book_id → books` | `RESTRICT` | история выдач — учётные данные, книгу с выдачами удалить нельзя |
| `loans.user_id → users` | `RESTRICT` | читателя с историей выдач нельзя удалить (можно деактивировать через `is_active`) |

### Ограничения целостности (40)

- **Первичные ключи** — 7, в том числе составной `book_genres (book_id, genre_id)`.
- **Внешние ключи** — 6, по таблице выше.
- **Уникальность** — 8: `genres.slug`, `genres.title`, `books.isbn`, `profiles.ticket_number`, уникальные индексы `lower(authors.name)`, `lower(users.email)`, `book_genres_one_primary` (не больше одного основного жанра у книги, частичный), `loans_one_active_per_reader_and_book` (один читатель не может держать два экземпляра одной книги одновременно, частичный).
- **CHECK** — 19, среди них: `books_copies_available_range` (0 ≤ доступно ≤ всего), `books_isbn_digits`, `books_year_range`, `books_rating_range`, `loans_due_after_issue`, `loans_max_period` (не больше 60 дней), `loans_returned_after_issue`, `users_role_valid`, `users_email_format`, `profiles_phone_format`.

### Проверка ограничений

Результат `constraints-check.sql` (полный текст — `constraints-output.txt`):

| Операция | Ошибка |
|---|---|
| книга: доступно 3 из 1 | `violates check constraint "books_copies_available_range"` |
| выдача несуществующей книги 999 | `violates foreign key constraint "loans_book_id_fkey"` |
| срок возврата раньше выдачи | `violates check constraint "loans_due_after_issue"` |
| второй основной жанр у книги 1 | `duplicate key value violates unique constraint "book_genres_one_primary"` |
| удаление автора с книгами | `update or delete on table "authors" violates foreign key constraint "books_author_id_fkey"` |
| e-mail `reader@local` | `violates check constraint "users_email_format"` |

## Запросы

`queries.sql`: каталог с числом выдач (1), просроченные выдачи с числом дней (2), топ авторов (3), читатели без выдач (4), статистика по жанрам (5), пагинация с `count(*) OVER ()` (6), поиск по подстроке (7), книги нескольких жанров через M:N (8), согласованность счётчика (9), средний срок возврата (10), невостребованные книги (11), выдачи по месяцам и доля просрочки (12). Пример — запрос 2:

```
 id |   full_name   | ticket_number |               title               |   due_at   | days_overdue
----+---------------+---------------+-----------------------------------+------------+--------------
 12 | Артём Ли      |          1009 | Воскресение                       | 2026-10-25 |           56
  9 | Мария Иванова |          1006 | Основание                         | 2026-10-27 |           54
 10 | Тимур Каримов |          1007 | Конец Вечности                    | 2026-10-29 |           52
 13 | Тимур Каримов |          1007 | Сами боги                         | 2026-11-09 |           41
 11 | Алина Ким     |          1004 | Стальные пещеры                   | 2026-11-16 |           34
 14 | Тимур Каримов |          1007 | Загадочное происшествие в Стайлзе | 2026-11-28 |           22
```

## Индексы

На 30 книгах PostgreSQL всегда выбирает последовательное чтение, поэтому замер — на базе с 100 030 книгами и 296 020 выдачами (`bench.sql`).

| Индекс | Запрос | До | После |
|---|---|---|---|
| `books_year_title_idx (year DESC, title)` | страница каталога «сначала новые»: `ORDER BY year DESC, title LIMIT 20 OFFSET 40` | Parallel Seq Scan + top-N heapsort, **19,5 мс** | Index Scan, сортировка не нужна, **0,17 мс** |
| `books_title_trgm_idx` (GIN, `pg_trgm`) | поиск `title ILIKE '%номер 4242 %'` | Seq Scan, отброшено 100 029 строк, **94,2 мс** | Bitmap Index Scan, **2,1 мс** |

Обычный B-tree не помогает `ILIKE '%…%'` (шаблон начинается с `%`), поэтому для поиска нужен триграммный GIN.

Наблюдение по ходу замера: для просроченных выдач (`returned_at IS NULL AND due_at < current_date`) отдельный индекс не понадобился — планировщик уже использует частичный уникальный индекс `loans_one_active_per_reader_and_book`, условие которого совпадает (`WHERE returned_at IS NULL`); запрос выполняется за 1,8 мс до и после. Планы целиком — `plans-before.txt`, `plans-after.txt`.
