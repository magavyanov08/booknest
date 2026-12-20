from collections.abc import Sequence

from sqlalchemy.orm import Session

from app.core.errors import ConflictError, FieldError, NotFoundError
from app.core.pagination import Pagination
from app.models import Book, BookGenre
from app.repositories.authors import AuthorRepository
from app.repositories.books import BookRepository
from app.schemas.book import BookCreate, BookFilters, BookUpdate


class BookService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.books = BookRepository(session)
        self.authors = AuthorRepository(session)

    def list(self, filters: BookFilters, page: Pagination, author_id: int | None = None) -> tuple[Sequence[Book], int]:
        if author_id is not None and self.authors.get(author_id) is None:
            raise NotFoundError("Автор не найден")
        return self.books.list(filters, page, author_id)

    def get(self, book_id: int) -> Book:
        book = self.books.get(book_id)
        if book is None:
            raise NotFoundError("Книга не найдена")
        return book

    def _set_primary_genre(self, book: Book, slug: str) -> None:
        genre = self.books.genre_by_slug(slug)
        if genre is None:
            raise FieldError("genre", "Неизвестный жанр")
        for link in book.genre_links:
            link.is_primary = False
        self.session.flush()
        current = next((link for link in book.genre_links if link.genre_id == genre.id), None)
        if current is None:
            book.genre_links.append(BookGenre(genre=genre, is_primary=True))
        else:
            current.is_primary = True

    def create(self, payload: BookCreate) -> Book:
        if self.authors.get(payload.author_id) is None:
            raise FieldError("author_id", "Автор не найден")
        if self.books.isbn_taken(payload.isbn):
            raise ConflictError("Книга с таким ISBN уже существует")
        book = Book(**payload.model_dump(exclude={"genre"}), genre_links=[])
        self.books.add(book)
        self._set_primary_genre(book, payload.genre)
        self.session.commit()
        return self.get(book.id)

    def update(self, book_id: int, payload: BookUpdate) -> Book:
        book = self.get(book_id)
        changes = payload.model_dump(exclude_unset=True)
        empty = next((key for key, value in changes.items() if value is None), None)
        if empty is not None:
            raise FieldError(empty, "Поле не может быть пустым")
        if "author_id" in changes and self.authors.get(changes["author_id"]) is None:
            raise FieldError("author_id", "Автор не найден")
        if "isbn" in changes and self.books.isbn_taken(changes["isbn"], exclude_id=book_id):
            raise ConflictError("Книга с таким ISBN уже существует")
        total = changes.get("copies_total", book.copies_total)
        available = changes.get("copies_available", book.copies_available)
        if available > total:
            raise FieldError("copies_available", "Доступных экземпляров не может быть больше, чем всего")
        genre = changes.pop("genre", None)
        for key, value in changes.items():
            setattr(book, key, value)
        if genre is not None:
            self._set_primary_genre(book, genre)
        self.session.commit()
        self.session.expire(book)
        return self.get(book_id)

    def delete(self, book_id: int) -> None:
        book = self.get(book_id)
        if self.books.has_loans(book_id):
            raise ConflictError("Нельзя удалить книгу, у которой есть история выдач")
        self.books.delete(book)
        self.session.commit()
