"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-12-20 03:49:07.310982

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "authors",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("birth_year", sa.SmallInteger(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("btrim(name) <> ''", name=op.f("authors_name_not_blank")),
        sa.CheckConstraint("birth_year BETWEEN 1000 AND 2100", name=op.f("authors_birth_year_range")),
        sa.PrimaryKeyConstraint("id", name=op.f("authors_pkey")),
    )
    op.create_index("authors_name_unique", "authors", [sa.literal_column("lower(name)")], unique=True)
    op.create_table(
        "genres",
        sa.Column("id", sa.SmallInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("slug", sa.String(length=30), nullable=False),
        sa.Column("title", sa.String(length=60), nullable=False),
        sa.CheckConstraint("slug ~ '^[a-z][a-z-]*$'", name=op.f("genres_slug_format")),
        sa.PrimaryKeyConstraint("id", name=op.f("genres_pkey")),
        sa.UniqueConstraint("slug", name=op.f("genres_slug_key")),
        sa.UniqueConstraint("title", name=op.f("genres_title_key")),
    )
    op.create_table(
        "users",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=20), server_default="reader", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint(
            "email ~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$'", name=op.f("users_email_format")
        ),
        sa.CheckConstraint("role IN ('reader', 'librarian')", name=op.f("users_role_valid")),
        sa.PrimaryKeyConstraint("id", name=op.f("users_pkey")),
    )
    op.create_index("users_email_unique", "users", [sa.literal_column("lower(email)")], unique=True)
    op.create_table(
        "books",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("isbn", sa.CHAR(length=13), nullable=False),
        sa.Column("year", sa.SmallInteger(), nullable=False),
        sa.Column("author_id", sa.BigInteger(), nullable=False),
        sa.Column("pages", sa.SmallInteger(), nullable=False),
        sa.Column("copies_total", sa.SmallInteger(), nullable=False),
        sa.Column("copies_available", sa.SmallInteger(), nullable=False),
        sa.Column("rating", sa.Numeric(precision=2, scale=1), nullable=True),
        sa.Column("description", sa.Text(), server_default="", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("btrim(title) <> ''", name=op.f("books_title_not_blank")),
        sa.CheckConstraint("isbn ~ '^[0-9]{13}$'", name=op.f("books_isbn_digits")),
        sa.CheckConstraint("char_length(description) <= 2000", name=op.f("books_description_length")),
        sa.CheckConstraint("copies_available BETWEEN 0 AND copies_total", name=op.f("books_copies_available_range")),
        sa.CheckConstraint("copies_total BETWEEN 1 AND 100", name=op.f("books_copies_total_range")),
        sa.CheckConstraint("pages BETWEEN 1 AND 5000", name=op.f("books_pages_range")),
        sa.CheckConstraint("rating BETWEEN 0 AND 5", name=op.f("books_rating_range")),
        sa.CheckConstraint("year BETWEEN 1450 AND 2100", name=op.f("books_year_range")),
        sa.ForeignKeyConstraint(["author_id"], ["authors.id"], name=op.f("books_author_id_fkey"), ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name=op.f("books_pkey")),
        sa.UniqueConstraint("isbn", name=op.f("books_isbn_key")),
    )
    op.create_index(op.f("books_author_id_idx"), "books", ["author_id"], unique=False)
    op.create_table(
        "profiles",
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("ticket_number", sa.Integer(), nullable=False),
        sa.Column("phone", sa.String(length=20), nullable=True),
        sa.CheckConstraint("btrim(full_name) <> ''", name=op.f("profiles_full_name_not_blank")),
        sa.CheckConstraint("phone ~ '^\\+?[0-9]{10,15}$'", name=op.f("profiles_phone_format")),
        sa.CheckConstraint("ticket_number > 0", name=op.f("profiles_ticket_positive")),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("profiles_user_id_fkey"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id", name=op.f("profiles_pkey")),
        sa.UniqueConstraint("ticket_number", name=op.f("profiles_ticket_number_key")),
    )
    op.create_table(
        "book_genres",
        sa.Column("book_id", sa.BigInteger(), nullable=False),
        sa.Column("genre_id", sa.SmallInteger(), nullable=False),
        sa.Column("is_primary", sa.Boolean(), server_default="false", nullable=False),
        sa.ForeignKeyConstraint(["book_id"], ["books.id"], name=op.f("book_genres_book_id_fkey"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["genre_id"], ["genres.id"], name=op.f("book_genres_genre_id_fkey"), ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("book_id", "genre_id", name=op.f("book_genres_pkey")),
    )
    op.create_index(op.f("book_genres_genre_id_idx"), "book_genres", ["genre_id"], unique=False)
    op.create_index(
        "book_genres_one_primary", "book_genres", ["book_id"], unique=True, postgresql_where=sa.text("is_primary")
    )
    op.create_table(
        "loans",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("book_id", sa.BigInteger(), nullable=False),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("issued_at", sa.Date(), server_default=sa.text("CURRENT_DATE"), nullable=False),
        sa.Column("due_at", sa.Date(), nullable=False),
        sa.Column("returned_at", sa.Date(), nullable=True),
        sa.CheckConstraint("due_at - issued_at <= 60", name=op.f("loans_max_period")),
        sa.CheckConstraint("due_at > issued_at", name=op.f("loans_due_after_issue")),
        sa.CheckConstraint("returned_at IS NULL OR returned_at >= issued_at", name=op.f("loans_returned_after_issue")),
        sa.ForeignKeyConstraint(["book_id"], ["books.id"], name=op.f("loans_book_id_fkey"), ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("loans_user_id_fkey"), ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name=op.f("loans_pkey")),
    )
    op.create_index(op.f("loans_book_id_idx"), "loans", ["book_id"], unique=False)
    op.create_index(
        "loans_one_active_per_reader_and_book",
        "loans",
        ["book_id", "user_id"],
        unique=True,
        postgresql_where=sa.text("returned_at IS NULL"),
    )
    op.create_index(op.f("loans_user_id_idx"), "loans", ["user_id"], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f("loans_user_id_idx"), table_name="loans")
    op.drop_index(
        "loans_one_active_per_reader_and_book", table_name="loans", postgresql_where=sa.text("returned_at IS NULL")
    )
    op.drop_index(op.f("loans_book_id_idx"), table_name="loans")
    op.drop_table("loans")
    op.drop_index("book_genres_one_primary", table_name="book_genres", postgresql_where=sa.text("is_primary"))
    op.drop_index(op.f("book_genres_genre_id_idx"), table_name="book_genres")
    op.drop_table("book_genres")
    op.drop_table("profiles")
    op.drop_index(op.f("books_author_id_idx"), table_name="books")
    op.drop_table("books")
    op.drop_index("users_email_unique", table_name="users")
    op.drop_table("users")
    op.drop_table("genres")
    op.drop_index("authors_name_unique", table_name="authors")
    op.drop_table("authors")
