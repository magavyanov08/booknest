\echo '1. Каталог: книги с автором, основным жанром и числом выдач'
SELECT b.id, b.title, a.name AS author, g.title AS genre, b.year,
       b.copies_available || '/' || b.copies_total AS available,
       count(l.id) AS loans_total
FROM books b
JOIN authors a ON a.id = b.author_id
JOIN book_genres bg ON bg.book_id = b.id AND bg.is_primary
JOIN genres g ON g.id = bg.genre_id
LEFT JOIN loans l ON l.book_id = b.id
GROUP BY b.id, a.name, g.title
ORDER BY loans_total DESC, b.title
LIMIT 10;

\echo '2. Просроченные выдачи: кто, что и на сколько дней'
SELECT l.id, p.full_name, p.ticket_number, b.title, l.due_at,
       current_date - l.due_at AS days_overdue
FROM loans l
JOIN users u ON u.id = l.user_id
JOIN profiles p ON p.user_id = u.id
JOIN books b ON b.id = l.book_id
WHERE l.returned_at IS NULL AND l.due_at < current_date
ORDER BY days_overdue DESC;

\echo '3. Топ авторов по числу выдач'
SELECT a.name, count(l.id) AS loans, count(DISTINCT b.id) AS books
FROM authors a
JOIN books b ON b.author_id = a.id
LEFT JOIN loans l ON l.book_id = b.id
GROUP BY a.id
ORDER BY loans DESC, a.name;

\echo '4. Читатели без единой выдачи'
SELECT u.email, p.full_name
FROM users u
JOIN profiles p ON p.user_id = u.id
WHERE u.role = 'reader'
  AND NOT EXISTS (SELECT 1 FROM loans l WHERE l.user_id = u.id)
ORDER BY p.full_name;

\echo '5. Статистика по жанрам: книги, средний рейтинг, экземпляры на руках'
SELECT g.title AS genre, count(DISTINCT bg.book_id) AS books,
       round(avg(b.rating), 2) AS avg_rating,
       sum(b.copies_total - b.copies_available) AS on_hand
FROM genres g
LEFT JOIN book_genres bg ON bg.genre_id = g.id
LEFT JOIN books b ON b.id = bg.book_id
GROUP BY g.id
ORDER BY books DESC;

\echo '6. Пагинация каталога: 2-я страница по 10, сначала новые'
SELECT b.id, b.title, b.year, count(*) OVER () AS total
FROM books b
ORDER BY b.year DESC, b.title
LIMIT 10 OFFSET 10;

\echo '7. Поиск по подстроке названия или автора без учёта регистра'
SELECT b.title, a.name
FROM books b
JOIN authors a ON a.id = b.author_id
WHERE b.title ILIKE '%убийств%' OR a.name ILIKE '%убийств%'
ORDER BY b.title;

\echo '8. Книги нескольких жанров (связь M:N)'
SELECT b.title, string_agg(g.title, ', ' ORDER BY bg.is_primary DESC, g.title) AS genres
FROM books b
JOIN book_genres bg ON bg.book_id = b.id
JOIN genres g ON g.id = bg.genre_id
GROUP BY b.id
HAVING count(*) > 1
ORDER BY b.title;

\echo '9. Проверка согласованности: доступно = всего − выдано на руки'
SELECT b.id, b.title, b.copies_total, b.copies_available,
       count(l.id) FILTER (WHERE l.returned_at IS NULL) AS on_hand
FROM books b
LEFT JOIN loans l ON l.book_id = b.id
GROUP BY b.id
HAVING b.copies_total - b.copies_available <> count(l.id) FILTER (WHERE l.returned_at IS NULL);

\echo '10. Средний срок возврата по читателям (только вернувшие книги)'
SELECT p.full_name, count(*) AS returned, round(avg(l.returned_at - l.issued_at), 1) AS avg_days
FROM loans l
JOIN profiles p ON p.user_id = l.user_id
WHERE l.returned_at IS NOT NULL
GROUP BY p.full_name
ORDER BY avg_days;

\echo '11. Книги, которые ни разу не выдавались, с полностью свободными экземплярами'
SELECT b.title, a.name, b.copies_total
FROM books b
JOIN authors a ON a.id = b.author_id
WHERE NOT EXISTS (SELECT 1 FROM loans l WHERE l.book_id = b.id)
ORDER BY a.name, b.title;

\echo '12. Выдачи по месяцам и доля просроченных'
SELECT to_char(date_trunc('month', issued_at), 'YYYY-MM') AS month,
       count(*) AS loans,
       count(*) FILTER (WHERE returned_at IS NULL AND due_at < current_date) AS overdue,
       round(100.0 * count(*) FILTER (WHERE returned_at IS NULL AND due_at < current_date) / count(*), 1) AS overdue_pct
FROM loans
GROUP BY 1
ORDER BY 1;
