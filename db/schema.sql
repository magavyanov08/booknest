BEGIN;

DROP TABLE IF EXISTS loans, profiles, users, book_genres, books, genres, authors CASCADE;

CREATE TABLE authors (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        varchar(120) NOT NULL,
    birth_year  smallint,
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT authors_name_not_blank CHECK (btrim(name) <> ''),
    CONSTRAINT authors_birth_year_range CHECK (birth_year BETWEEN 1000 AND 2100)
);
CREATE UNIQUE INDEX authors_name_unique ON authors (lower(name));

CREATE TABLE genres (
    id     smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug   varchar(30) NOT NULL UNIQUE,
    title  varchar(60) NOT NULL UNIQUE,
    CONSTRAINT genres_slug_format CHECK (slug ~ '^[a-z][a-z-]*$')
);

CREATE TABLE books (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title             varchar(200) NOT NULL,
    isbn              char(13) NOT NULL UNIQUE,
    year              smallint NOT NULL,
    author_id         bigint NOT NULL REFERENCES authors (id) ON DELETE RESTRICT,
    pages             smallint NOT NULL,
    copies_total      smallint NOT NULL,
    copies_available  smallint NOT NULL,
    rating            numeric(2, 1),
    description       text NOT NULL DEFAULT '',
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT books_title_not_blank CHECK (btrim(title) <> ''),
    CONSTRAINT books_isbn_digits CHECK (isbn ~ '^[0-9]{13}$'),
    CONSTRAINT books_year_range CHECK (year BETWEEN 1450 AND 2100),
    CONSTRAINT books_pages_range CHECK (pages BETWEEN 1 AND 5000),
    CONSTRAINT books_copies_total_range CHECK (copies_total BETWEEN 1 AND 100),
    CONSTRAINT books_copies_available_range CHECK (copies_available BETWEEN 0 AND copies_total),
    CONSTRAINT books_rating_range CHECK (rating BETWEEN 0 AND 5),
    CONSTRAINT books_description_length CHECK (char_length(description) <= 2000)
);
CREATE INDEX books_author_id_idx ON books (author_id);

CREATE TABLE book_genres (
    book_id     bigint NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    genre_id    smallint NOT NULL REFERENCES genres (id) ON DELETE RESTRICT,
    is_primary  boolean NOT NULL DEFAULT false,
    PRIMARY KEY (book_id, genre_id)
);
CREATE INDEX book_genres_genre_id_idx ON book_genres (genre_id);
CREATE UNIQUE INDEX book_genres_one_primary ON book_genres (book_id) WHERE is_primary;

CREATE TABLE users (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email          varchar(254) NOT NULL,
    password_hash  varchar(255) NOT NULL,
    role           varchar(20) NOT NULL DEFAULT 'reader',
    is_active      boolean NOT NULL DEFAULT true,
    created_at     timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT users_email_format CHECK (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
    CONSTRAINT users_role_valid CHECK (role IN ('reader', 'librarian'))
);
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));

CREATE TABLE profiles (
    user_id        bigint PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    full_name      varchar(120) NOT NULL,
    ticket_number  integer NOT NULL UNIQUE,
    phone          varchar(20),
    CONSTRAINT profiles_full_name_not_blank CHECK (btrim(full_name) <> ''),
    CONSTRAINT profiles_ticket_positive CHECK (ticket_number > 0),
    CONSTRAINT profiles_phone_format CHECK (phone ~ '^\+?[0-9]{10,15}$')
);

CREATE TABLE loans (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id      bigint NOT NULL REFERENCES books (id) ON DELETE RESTRICT,
    user_id      bigint NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    issued_at    date NOT NULL DEFAULT current_date,
    due_at       date NOT NULL,
    returned_at  date,
    CONSTRAINT loans_due_after_issue CHECK (due_at > issued_at),
    CONSTRAINT loans_max_period CHECK (due_at - issued_at <= 60),
    CONSTRAINT loans_returned_after_issue CHECK (returned_at IS NULL OR returned_at >= issued_at)
);
CREATE INDEX loans_book_id_idx ON loans (book_id);
CREATE INDEX loans_user_id_idx ON loans (user_id);
CREATE UNIQUE INDEX loans_one_active_per_reader_and_book ON loans (book_id, user_id) WHERE returned_at IS NULL;

COMMIT;
