\echo 'Синтетические данные для замера: 100 000 книг и 300 000 выдач'
INSERT INTO books (title, isbn, year, author_id, pages, copies_total, copies_available)
SELECT 'Книга номер ' || n || ' ' || md5(n::text), lpad((9780000000000 + n)::text, 13, '0'),
       1900 + n % 120, 1 + n % 5, 100 + n % 400, 10, 10
FROM generate_series(1, 100000) AS n;

INSERT INTO users (email, password_hash) SELECT 'bench' || n || '@booknest.local', 'x' FROM generate_series(1, 2000) AS n;

INSERT INTO loans (book_id, user_id, issued_at, due_at, returned_at)
SELECT 31 + n % 100000, 11 + n % 2000, d, d + 14, CASE WHEN n % 50 = 0 THEN NULL ELSE d + 7 END
FROM generate_series(1, 300000) AS n, LATERAL (SELECT current_date - 400 + n % 380 AS d) AS t
ON CONFLICT DO NOTHING;
ANALYZE;
