from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CHAR,
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Numeric,
    SmallInteger,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Author(Base):
    __tablename__ = "authors"
    __table_args__ = (
        CheckConstraint("btrim(name) <> ''", name="name_not_blank"),
        CheckConstraint("birth_year BETWEEN 1000 AND 2100", name="birth_year_range"),
        Index("authors_name_unique", func.lower(text("name")), unique=True),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    birth_year: Mapped[int | None] = mapped_column(SmallInteger)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    books: Mapped[list["Book"]] = relationship(back_populates="author", lazy="raise_on_sql")


class Genre(Base):
    __tablename__ = "genres"
    __table_args__ = (CheckConstraint("slug ~ '^[a-z][a-z-]*$'", name="slug_format"),)

    id: Mapped[int] = mapped_column(SmallInteger, Identity(always=True), primary_key=True)
    slug: Mapped[str] = mapped_column(String(30), unique=True)
    title: Mapped[str] = mapped_column(String(60), unique=True)


class Book(Base):
    __tablename__ = "books"
    __table_args__ = (
        CheckConstraint("btrim(title) <> ''", name="title_not_blank"),
        CheckConstraint("isbn ~ '^[0-9]{13}$'", name="isbn_digits"),
        CheckConstraint("year BETWEEN 1450 AND 2100", name="year_range"),
        CheckConstraint("pages BETWEEN 1 AND 5000", name="pages_range"),
        CheckConstraint("copies_total BETWEEN 1 AND 100", name="copies_total_range"),
        CheckConstraint("copies_available BETWEEN 0 AND copies_total", name="copies_available_range"),
        CheckConstraint("rating BETWEEN 0 AND 5", name="rating_range"),
        CheckConstraint("char_length(description) <= 2000", name="description_length"),
        Index("books_year_title_idx", text("year DESC"), "title"),
        Index("books_title_trgm_idx", "title", postgresql_using="gin", postgresql_ops={"title": "gin_trgm_ops"}),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    isbn: Mapped[str] = mapped_column(CHAR(13), unique=True)
    year: Mapped[int] = mapped_column(SmallInteger)
    author_id: Mapped[int] = mapped_column(ForeignKey("authors.id", ondelete="RESTRICT"), index=True)
    pages: Mapped[int] = mapped_column(SmallInteger)
    copies_total: Mapped[int] = mapped_column(SmallInteger)
    copies_available: Mapped[int] = mapped_column(SmallInteger)
    rating: Mapped[Decimal | None] = mapped_column(Numeric(2, 1))
    description: Mapped[str] = mapped_column(Text, server_default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    author: Mapped[Author] = relationship(back_populates="books", lazy="raise_on_sql")
    genre_links: Mapped[list["BookGenre"]] = relationship(
        back_populates="book", cascade="all, delete-orphan", passive_deletes=True, lazy="raise_on_sql"
    )

    @property
    def genre(self) -> str:
        primary = next((link for link in self.genre_links if link.is_primary), None)
        return primary.genre.slug if primary else ""

    @property
    def genres(self) -> list[str]:
        return [link.genre.slug for link in sorted(self.genre_links, key=lambda link: not link.is_primary)]


class BookGenre(Base):
    __tablename__ = "book_genres"
    __table_args__ = (Index("book_genres_one_primary", "book_id", unique=True, postgresql_where=text("is_primary")),)

    book_id: Mapped[int] = mapped_column(ForeignKey("books.id", ondelete="CASCADE"), primary_key=True)
    genre_id: Mapped[int] = mapped_column(
        SmallInteger, ForeignKey("genres.id", ondelete="RESTRICT"), primary_key=True, index=True
    )
    is_primary: Mapped[bool] = mapped_column(server_default="false")

    book: Mapped[Book] = relationship(back_populates="genre_links", lazy="raise_on_sql")
    genre: Mapped[Genre] = relationship(lazy="raise_on_sql")
