from collections.abc import Sequence

from sqlalchemy.orm import Session

from app.core.errors import ConflictError, NotFoundError
from app.core.pagination import Pagination
from app.models import Author
from app.repositories.authors import AuthorRepository
from app.schemas.author import AuthorCreate, AuthorUpdate


class AuthorService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.authors = AuthorRepository(session)

    def list(self, q: str, page: Pagination) -> tuple[Sequence[Author], int]:
        return self.authors.list(q, page)

    def get(self, author_id: int) -> Author:
        author = self.authors.get(author_id)
        if author is None:
            raise NotFoundError("Автор не найден")
        return author

    def create(self, payload: AuthorCreate) -> Author:
        if self.authors.name_taken(payload.name):
            raise ConflictError("Автор с таким именем уже существует")
        author = Author(name=payload.name)
        self.authors.add(author)
        self.session.commit()
        return author

    def update(self, author_id: int, payload: AuthorUpdate) -> Author:
        author = self.get(author_id)
        if payload.name is not None:
            if self.authors.name_taken(payload.name, exclude_id=author_id):
                raise ConflictError("Автор с таким именем уже существует")
            author.name = payload.name
            self.session.commit()
        return author

    def delete(self, author_id: int) -> None:
        author = self.get(author_id)
        if self.authors.has_books(author_id):
            raise ConflictError("Нельзя удалить автора, у которого есть книги")
        self.authors.delete(author)
        self.session.commit()
