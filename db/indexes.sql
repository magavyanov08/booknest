CREATE INDEX books_year_title_idx ON books (year DESC, title);

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX books_title_trgm_idx ON books USING gin (title gin_trgm_ops);

ANALYZE books;
