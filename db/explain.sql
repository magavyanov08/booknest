\echo 'Запрос А: страница каталога, сначала новые'
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT id, title, year FROM books ORDER BY year DESC, title LIMIT 20 OFFSET 40;

\echo 'Запрос Б: поиск подстроки в названии'
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT id, title FROM books WHERE title ILIKE '%номер 4242 %';

\echo 'Запрос В: просроченные выдачи'
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT id, book_id, user_id, due_at FROM loans
WHERE returned_at IS NULL AND due_at < current_date ORDER BY due_at;
