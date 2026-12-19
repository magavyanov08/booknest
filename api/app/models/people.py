from datetime import date, datetime

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, Identity, Index, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.catalog import Book


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(r"email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'", name="email_format"),
        CheckConstraint("role IN ('reader', 'librarian')", name="role_valid"),
        Index("users_email_unique", func.lower(text("email")), unique=True),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    email: Mapped[str] = mapped_column(String(254))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), server_default="reader")
    is_active: Mapped[bool] = mapped_column(server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    profile: Mapped["Profile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan", lazy="raise_on_sql"
    )


class Profile(Base):
    __tablename__ = "profiles"
    __table_args__ = (
        CheckConstraint("btrim(full_name) <> ''", name="full_name_not_blank"),
        CheckConstraint("ticket_number > 0", name="ticket_positive"),
        CheckConstraint(r"phone ~ '^\+?[0-9]{10,15}$'", name="phone_format"),
    )

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120))
    ticket_number: Mapped[int] = mapped_column(unique=True)
    phone: Mapped[str | None] = mapped_column(String(20))

    user: Mapped[User] = relationship(back_populates="profile", lazy="raise_on_sql")


class Loan(Base):
    __tablename__ = "loans"
    __table_args__ = (
        CheckConstraint("due_at > issued_at", name="due_after_issue"),
        CheckConstraint("due_at - issued_at <= 60", name="max_period"),
        CheckConstraint("returned_at IS NULL OR returned_at >= issued_at", name="returned_after_issue"),
        Index(
            "loans_one_active_per_reader_and_book",
            "book_id",
            "user_id",
            unique=True,
            postgresql_where=text("returned_at IS NULL"),
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id", ondelete="RESTRICT"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), index=True)
    issued_at: Mapped[date] = mapped_column(server_default=func.current_date())
    due_at: Mapped[date]
    returned_at: Mapped[date | None]

    book: Mapped[Book] = relationship(lazy="raise_on_sql")
    user: Mapped[User] = relationship(lazy="raise_on_sql")
