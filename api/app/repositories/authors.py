from collections.abc import Sequence

from sqlalchemy import exists, func, select
from sqlalchemy.orm import Session

from app.core.pagination import Pagination
from app.models import Author, Book


class AuthorRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def list(self, q: str, page: Pagination) -> tuple[Sequence[Author], int]:
        query = select(Author)
        if q.strip():
            query = query.where(Author.name.ilike(f"%{q.strip()}%"))
        total = self.session.scalar(select(func.count()).select_from(query.subquery())) or 0
        items = self.session.scalars(query.order_by(Author.name, Author.id).offset(page.offset).limit(page.size)).all()
        return items, total

    def get(self, author_id: int) -> Author | None:
        return self.session.get(Author, author_id)

    def name_taken(self, name: str, exclude_id: int | None = None) -> bool:
        query = select(Author.id).where(func.lower(Author.name) == name.lower())
        if exclude_id is not None:
            query = query.where(Author.id != exclude_id)
        return self.session.scalar(query) is not None

    def has_books(self, author_id: int) -> bool:
        return self.session.scalar(select(exists().where(Book.author_id == author_id))) or False

    def add(self, author: Author) -> None:
        self.session.add(author)

    def delete(self, author: Author) -> None:
        self.session.delete(author)
