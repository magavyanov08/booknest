"""search indexes

Revision ID: 0002
Revises: 0001
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0002"
down_revision: str | Sequence[str] | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    op.execute("CREATE INDEX books_year_title_idx ON books (year DESC, title)")
    op.execute("CREATE INDEX books_title_trgm_idx ON books USING gin (title gin_trgm_ops)")


def downgrade() -> None:
    op.drop_index("books_title_trgm_idx", table_name="books")
    op.drop_index("books_year_title_idx", table_name="books")
