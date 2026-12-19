from collections.abc import Sequence

from sqlalchemy import Select, exists, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.pagination import Pagination
from app.models import Author, Book, BookGenre, Genre, Loan
from app.schemas.book import BookFilters

SORT_COLUMNS = {"title": Book.title, "year": Book.year, "rating": Book.rating}


def _with_relations(query: Select[tuple[Book]]) -> Select[tuple[Book]]:
    return query.options(
        selectinload(Book.author),
        selectinload(Book.genre_links).selectinload(BookGenre.genre),
    )


class BookRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def list(self, filters: BookFilters, page: Pagination, author_id: int | None = None) -> tuple[Sequence[Book], int]:
        query = select(Book).join(Book.author)
        if author_id is not None:
            query = query.where(Book.author_id == author_id)
        if filters.q.strip():
            pattern = f"%{filters.q.strip()}%"
            query = query.where(or_(Book.title.ilike(pattern), Author.name.ilike(pattern)))
        if filters.genre is not None:
            query = query.where(
                exists()
                .where(BookGenre.book_id == Book.id)
                .where(BookGenre.genre_id == Genre.id)
                .where(Genre.slug == filters.genre)
            )
        if filters.available_only:
            query = query.where(Book.copies_available > 0)

        total = self.session.scalar(select(func.count()).select_from(query.subquery())) or 0
        order = [
            SORT_COLUMNS[item.removeprefix("-")].desc().nulls_last()
            if item.startswith("-")
            else SORT_COLUMNS[item].asc().nulls_last()
            for item in filters.sort
        ]
        query = _with_relations(query.order_by(*order, Book.id).offset(page.offset).limit(page.size))
        return self.session.scalars(query).all(), total

    def get(self, book_id: int) -> Book | None:
        return self.session.scalar(_with_relations(select(Book).where(Book.id == book_id)))

    def get_for_update(self, book_id: int) -> Book | None:
        return self.session.scalar(select(Book).where(Book.id == book_id).with_for_update())

    def isbn_taken(self, isbn: str, exclude_id: int | None = None) -> bool:
        query = select(Book.id).where(Book.isbn == isbn)
        if exclude_id is not None:
            query = query.where(Book.id != exclude_id)
        return self.session.scalar(query) is not None

    def genre_by_slug(self, slug: str) -> Genre | None:
        return self.session.scalar(select(Genre).where(Genre.slug == slug))

    def has_loans(self, book_id: int) -> bool:
        return self.session.scalar(select(exists().where(Loan.book_id == book_id))) or False

    def add(self, book: Book) -> None:
        self.session.add(book)

    def delete(self, book: Book) -> None:
        self.session.delete(book)
