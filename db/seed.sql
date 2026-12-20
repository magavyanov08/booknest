BEGIN;

TRUNCATE loans, profiles, users, book_genres, books, genres, authors RESTART IDENTITY CASCADE;

INSERT INTO authors (name, birth_year) VALUES
    ('Фёдор Достоевский', 1821),
    ('Лев Толстой', 1828),
    ('Агата Кристи', 1890),
    ('Айзек Азимов', 1920),
    ('Аркадий и Борис Стругацкие', NULL);

INSERT INTO genres (slug, title) VALUES
    ('classic', 'Классика'),
    ('sci-fi', 'Научная фантастика'),
    ('fantasy', 'Фэнтези'),
    ('dystopia', 'Антиутопия'),
    ('detective', 'Детектив');

INSERT INTO books (title, isbn, year, author_id, pages, copies_total, copies_available, rating, description) VALUES
    ('Преступление и наказание', '9785010000172', 1866, 1, 570, 3, 2, 4.7, ''),
    ('Идиот', '9785010000349', 1869, 1, 670, 1, 1, 4.6, ''),
    ('Бесы', '9785010000516', 1872, 1, 320, 1, 1, 4.5, ''),
    ('Братья Карамазовы', '9785010000684', 1880, 1, 270, 2, 2, 4.8, ''),
    ('Записки из подполья', '9785010000851', 1864, 1, 220, 1, 1, 4.3, ''),
    ('Белые ночи', '9785010001025', 1848, 1, 770, 4, 4, 4.4, ''),
    ('Война и мир', '9785010001193', 1869, 2, 860, 2, 2, 4.8, ''),
    ('Анна Каренина', '9785010001360', 1878, 2, 720, 2, 2, 4.6, ''),
    ('Воскресение', '9785010001537', 1899, 2, 310, 2, 1, 4.2, ''),
    ('Смерть Ивана Ильича', '9785010001704', 1886, 2, 640, 4, 4, 4.5, ''),
    ('Крейцерова соната', '9785010001872', 1889, 2, 650, 1, 1, 4.1, ''),
    ('Хаджи-Мурат', '9785010002046', 1912, 2, 420, 4, 4, 4.4, ''),
    ('Убийство в «Восточном экспрессе»', '9785010002213', 1934, 3, 490, 1, 1, 4.6, ''),
    ('Десять негритят', '9785010002381', 1939, 3, 170, 3, 3, 4.8, ''),
    ('Убийство Роджера Экройда', '9785010002558', 1926, 3, 380, 2, 2, 4.7, ''),
    ('Смерть на Ниле', '9785010002725', 1937, 3, 880, 4, 4, 4.5, ''),
    ('Загадочное происшествие в Стайлзе', '9785010002893', 1920, 3, 200, 1, 0, 4.3, ''),
    ('Мышеловка', '9785010003067', 1952, 3, 420, 2, 2, 4.2, ''),
    ('Основание', '9785010003234', 1951, 4, 480, 4, 2, 4.5, ''),
    ('Я, робот', '9785010003401', 1950, 4, 570, 1, 1, 4.3, ''),
    ('Конец Вечности', '9785010003579', 1955, 4, 640, 3, 2, 4.6, ''),
    ('Стальные пещеры', '9785010003746', 1954, 4, 240, 1, 0, 4.4, ''),
    ('Сами боги', '9785010003913', 1972, 4, 410, 2, 0, 4.2, ''),
    ('Двухсотлетний человек', '9785010004088', 1976, 4, 160, 2, 2, 4.1, ''),
    ('Пикник на обочине', '9785010004255', 1972, 5, 620, 3, 2, 4.7, ''),
    ('Трудно быть богом', '9785010004422', 1964, 5, 310, 4, 4, 4.6, ''),
    ('Понедельник начинается в субботу', '9785010004590', 1965, 5, 880, 4, 4, 4.7, ''),
    ('Обитаемый остров', '9785010004767', 1969, 5, 640, 2, 1, 4.4, ''),
    ('Град обреченный', '9785010004934', 1988, 5, 340, 2, 2, 4.3, ''),
    ('Улитка на склоне', '9785010005108', 1966, 5, 440, 3, 2, 4.0, '');

INSERT INTO book_genres (book_id, genre_id, is_primary)
SELECT b.id, g.id, v.is_primary
FROM (VALUES
    (1, 'classic', true),
    (1, 'detective', false),
    (2, 'classic', true),
    (3, 'classic', true),
    (4, 'classic', true),
    (4, 'detective', false),
    (5, 'classic', true),
    (6, 'classic', true),
    (7, 'classic', true),
    (8, 'classic', true),
    (9, 'classic', true),
    (10, 'classic', true),
    (11, 'classic', true),
    (12, 'classic', true),
    (13, 'detective', true),
    (14, 'detective', true),
    (15, 'detective', true),
    (16, 'detective', true),
    (17, 'detective', true),
    (18, 'detective', true),
    (19, 'sci-fi', true),
    (20, 'sci-fi', true),
    (21, 'sci-fi', true),
    (21, 'dystopia', false),
    (22, 'sci-fi', true),
    (22, 'detective', false),
    (23, 'sci-fi', true),
    (24, 'sci-fi', true),
    (25, 'sci-fi', true),
    (26, 'sci-fi', true),
    (26, 'fantasy', false),
    (27, 'fantasy', true),
    (27, 'sci-fi', false),
    (28, 'sci-fi', true),
    (28, 'dystopia', false),
    (29, 'dystopia', true),
    (29, 'sci-fi', false),
    (30, 'dystopia', true)
) AS v (book_id, slug, is_primary)
JOIN books b ON b.id = v.book_id
JOIN genres g ON g.slug = v.slug;

INSERT INTO users (email, password_hash, role) VALUES
    ('librarian@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'librarian'),
    ('librarian2@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'librarian'),
    ('member3@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member'),
    ('member4@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member'),
    ('member5@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member'),
    ('member6@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member'),
    ('member7@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member'),
    ('member8@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member'),
    ('member9@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member'),
    ('member10@booknest.local', '$2b$12$w7ysu3KOxmyS/EV6i01SOupSC.lPIA2xwudb7mVTejJcF40PsuHDG', 'member');

INSERT INTO profiles (user_id, full_name, ticket_number, phone) VALUES
    (1, 'Мадияр Рахмангали', 1001, '+77011000037'),
    (2, 'Айгерим Садыкова', 1002, '+77011000074'),
    (3, 'Данияр Ахметов', 1003, NULL),
    (4, 'Алина Ким', 1004, '+77011000148'),
    (5, 'Ерлан Жумабаев', 1005, '+77011000185'),
    (6, 'Мария Иванова', 1006, NULL),
    (7, 'Тимур Каримов', 1007, '+77011000259'),
    (8, 'Дана Оспанова', 1008, '+77011000296'),
    (9, 'Артём Ли', 1009, NULL),
    (10, 'Сабина Нурланова', 1010, '+77011000370');

INSERT INTO loans (book_id, user_id, issued_at, due_at, returned_at) VALUES
    (15, 10, current_date - 97, current_date - 67, current_date - 67),
    (19, 6, current_date - 63, current_date - 33, current_date - 45),
    (21, 5, current_date - 52, current_date - 31, current_date - 40),
    (5, 4, current_date - 108, current_date - 78, current_date - 85),
    (2, 9, current_date - 97, current_date - 67, current_date - 71),
    (20, 5, current_date - 119, current_date - 105, current_date - 108),
    (3, 3, current_date - 44, current_date - 30, current_date - 38),
    (20, 3, current_date - 99, current_date - 78, current_date - 82),
    (19, 6, current_date - 68, current_date - 54, NULL),
    (21, 7, current_date - 66, current_date - 52, NULL),
    (22, 4, current_date - 64, current_date - 34, NULL),
    (9, 9, current_date - 70, current_date - 56, NULL),
    (23, 7, current_date - 55, current_date - 41, NULL),
    (17, 7, current_date - 36, current_date - 22, NULL),
    (19, 4, current_date - 7, current_date + 7, NULL),
    (28, 7, current_date - 7, current_date + 7, NULL),
    (1, 3, current_date - 4, current_date + 10, NULL),
    (30, 3, current_date - 8, current_date + 13, NULL),
    (23, 9, current_date - 7, current_date + 7, NULL),
    (25, 7, current_date - 6, current_date + 8, NULL);

COMMIT;
