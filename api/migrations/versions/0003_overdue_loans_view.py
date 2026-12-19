"""overdue loans view

Revision ID: 0003
Revises: 0002
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003"
down_revision: str | Sequence[str] | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        CREATE VIEW overdue_loans AS
        SELECT l.id AS loan_id, l.book_id, b.title, l.user_id, p.full_name, p.ticket_number,
               l.issued_at, l.due_at, current_date - l.due_at AS days_overdue
        FROM loans l
        JOIN books b ON b.id = l.book_id
        LEFT JOIN profiles p ON p.user_id = l.user_id
        WHERE l.returned_at IS NULL AND l.due_at < current_date
        """
    )


def downgrade() -> None:
    op.execute("DROP VIEW overdue_loans")
