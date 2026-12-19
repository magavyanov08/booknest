\set ON_ERROR_STOP 0
\echo '1. Доступных экземпляров больше, чем всего'
INSERT INTO books (title, isbn, year, author_id, pages, copies_total, copies_available)
VALUES ('Тест', '9785010000001', 2000, 1, 100, 1, 3);
\echo '2. Выдача несуществующей книги'
INSERT INTO loans (book_id, user_id, due_at) VALUES (999, 3, current_date + 14);
\echo '3. Дата возврата раньше даты выдачи'
INSERT INTO loans (book_id, user_id, issued_at, due_at) VALUES (2, 3, '2026-12-10', '2026-12-01');
\echo '4. Второй основной жанр у одной книги'
INSERT INTO book_genres (book_id, genre_id, is_primary) VALUES (1, 3, true);
\echo '5. Удаление автора, у которого есть книги'
DELETE FROM authors WHERE id = 1;
\echo '6. E-mail без домена и неизвестная роль'
INSERT INTO users (email, password_hash, role) VALUES ('reader@local', 'x', 'admin');
