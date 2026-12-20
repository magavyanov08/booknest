"""rename reader role to member

Revision ID: 0004
Revises: 0003
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0004"
down_revision: str | Sequence[str] | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint(op.f("users_role_valid"), "users", type_="check")
    op.execute("UPDATE users SET role = 'member' WHERE role = 'reader'")
    op.alter_column("users", "role", server_default="member")
    op.create_check_constraint("role_valid", "users", "role IN ('member', 'librarian')")


def downgrade() -> None:
    op.drop_constraint(op.f("users_role_valid"), "users", type_="check")
    op.execute("UPDATE users SET role = 'reader' WHERE role = 'member'")
    op.alter_column("users", "role", server_default="reader")
    op.create_check_constraint("role_valid", "users", "role IN ('reader', 'librarian')")
