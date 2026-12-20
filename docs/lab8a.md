# ЛР 8, часть A. Схема PostgreSQL и SQL-запросы

Ветка `lab-8a/schema`. Всё содержимое — в папке `db/`, описание, ER-диаграмма и порядок запуска — `db/README.md`.

## Итог по требованиям

| Требование | Выполнено |
|---|---|
| ER-диаграмма и не менее 6 таблиц | 7 таблиц: `authors`, `books`, `genres`, `book_genres`, `users`, `profiles`, `loans`; диаграмма Mermaid в `db/README.md` |
| Связи 1:N, M:N с составным ключом, 1:1 | `authors–books`; `books–genres` через `book_genres (book_id, genre_id)`; `users–profiles` (ключ `profiles.user_id`) |
| ≥ 10 ограничений, осознанный `ON DELETE` | 40 ограничений (7 PK, 6 FK, 8 уникальных, 19 CHECK); выбор `RESTRICT` / `CASCADE` обоснован для каждого ключа |
| Наполнение 5 / 30 / 5 / 10 / 20 | проверено запросом: 5 авторов, 30 книг, 5 жанров, 10 пользователей, 20 выдач (8 возвращены, 6 просрочены) |
| 12 SQL-запросов | `db/queries.sql`, результат — `db/queries-output.txt` |
| 3 заведомо некорректные вставки | 6 операций, тексты ошибок — в `db/README.md` и `db/constraints-output.txt` |
| 2 индекса с планами до и после | каталог 19,5 → 0,17 мс, поиск по названию 94,2 → 2,1 мс (`EXPLAIN ANALYZE` на 100 тыс. книг) |

PostgreSQL 16.15, все скрипты выполнены с `ON_ERROR_STOP=1` на пустой базе.

## Скриншоты

ER-диаграмма построена из Mermaid-описания в `db/README.md`, остальные снимки — вывод скриптов из `db/`.

| | |
|---|---|
| ![ER-диаграмма](lab8a/er-diagram.png)<br>ER-диаграмма | ![Проверка ограничений](lab8a/constraints-output.png)<br>`db/constraints-check.sql`: каждое ограничение срабатывает |
| ![Планы до индексов](lab8a/plans-before.png)<br>`EXPLAIN ANALYZE` до индексов | ![Планы после индексов](lab8a/plans-after.png)<br>`EXPLAIN ANALYZE` после индексов |
