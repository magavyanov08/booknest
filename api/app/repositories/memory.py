import json
from dataclasses import asdict, dataclass, field, replace
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from app.core.errors import ConflictError, FieldError, NotFoundError
from app.core.pagination import Pagination
from app.schemas.author import AuthorCreate, AuthorUpdate
from app.schemas.book import BookCreate, BookFilters, BookUpdate


def _now() -> datetime:
    return datetime.now(UTC)


@dataclass
class AuthorRecord:
    id: int
    name: str
    created_at: datetime = field(default_factory=_now)


@dataclass
class BookRecord:
    id: int
    title: str
    isbn: str
    year: int
    genre: str
    author_id: int
    pages: int
    copies_total: int
    copies_available: int
    description: str
    rating: float | None = None
    created_at: datetime = field(default_factory=_now)
    updated_at: datetime = field(default_factory=_now)
    created_by: str = "seed"


class MemoryStore:
    def __init__(self) -> None:
        self.authors: dict[int, AuthorRecord] = {}
        self.books: dict[int, BookRecord] = {}
        self._next_author = 1
        self._next_book = 1

    def next_author_id(self) -> int:
        self._next_author = max([self._next_author, *[key + 1 for key in self.authors]])
        value = self._next_author
        self._next_author += 1
        return value

    def next_book_id(self) -> int:
        self._next_book = max([self._next_book, *[key + 1 for key in self.books]])
        value = self._next_book
        self._next_book += 1
        return value

    @classmethod
    def from_seed(cls, path: Path) -> "MemoryStore":
        store = cls()
        data = json.loads(path.read_text(encoding="utf-8"))
        for author in data["authors"]:
            store.authors[author["id"]] = AuthorRecord(id=author["id"], name=author["name"])
        for book in data["books"]:
            store.books[book["id"]] = BookRecord(**book)
        return store


def _sort_key(sort: str) -> tuple[str, bool]:
    return sort.removeprefix("-"), sort.startswith("-")


class BookRepository:
    def __init__(self, store: MemoryStore) -> None:
        self.store = store

    def to_read(self, book: BookRecord) -> dict[str, Any]:
        author = self.store.authors.get(book.author_id)
        data = asdict(book)
        data["author"] = {"id": book.author_id, "name": author.name if author else ""}
        return data

    def list(
        self, filters: BookFilters, page: Pagination, author_id: int | None = None
    ) -> tuple[list[dict[str, Any]], int]:
        needle = filters.q.strip().casefold()
        items = [self.to_read(book) for book in self.store.books.values()]
        items = [
            item
            for item in items
            if (author_id is None or item["author_id"] == author_id)
            and (filters.genre is None or item["genre"] == filters.genre)
            and (not filters.available_only or item["copies_available"] > 0)
            and (not needle or needle in item["title"].casefold() or needle in item["author"]["name"].casefold())
        ]
        items.sort(key=lambda item: item["id"])
        for sort in reversed(filters.sort):
            key, descending = _sort_key(sort)
            items.sort(key=lambda item, key=key: (item[key] is None, item[key]), reverse=descending)
        return items[page.offset : page.offset + page.size], len(items)

    def get(self, book_id: int) -> dict[str, Any]:
        book = self.store.books.get(book_id)
        if book is None:
            raise NotFoundError("Книга не найдена")
        return self.to_read(book)

    def _ensure_author(self, author_id: int) -> None:
        if author_id not in self.store.authors:
            raise FieldError("author_id", "Автор не найден")

    def _ensure_unique_isbn(self, isbn: str, exclude_id: int | None = None) -> None:
        if any(book.isbn == isbn and book.id != exclude_id for book in self.store.books.values()):
            raise ConflictError("Книга с таким ISBN уже существует")

    def create(self, payload: BookCreate) -> dict[str, Any]:
        self._ensure_author(payload.author_id)
        self._ensure_unique_isbn(payload.isbn)
        book = BookRecord(id=self.store.next_book_id(), created_by="api", **payload.model_dump())
        self.store.books[book.id] = book
        return self.to_read(book)

    def update(self, book_id: int, payload: BookUpdate) -> dict[str, Any]:
        book = self.store.books.get(book_id)
        if book is None:
            raise NotFoundError("Книга не найдена")
        changes = payload.model_dump(exclude_unset=True)
        if None in changes.values():
            field_name = next(key for key, value in changes.items() if value is None)
            raise FieldError(field_name, "Поле не может быть пустым")
        if "author_id" in changes:
            self._ensure_author(changes["author_id"])
        if "isbn" in changes:
            self._ensure_unique_isbn(changes["isbn"], exclude_id=book_id)
        merged = replace(book, **changes, updated_at=_now())
        if merged.copies_available > merged.copies_total:
            raise FieldError("copies_available", "Доступных экземпляров не может быть больше, чем всего")
        self.store.books[book_id] = merged
        return self.to_read(merged)

    def delete(self, book_id: int) -> None:
        if self.store.books.pop(book_id, None) is None:
            raise NotFoundError("Книга не найдена")


class AuthorRepository:
    def __init__(self, store: MemoryStore) -> None:
        self.store = store

    def list(self, q: str, page: Pagination) -> tuple[list[AuthorRecord], int]:
        needle = q.strip().casefold()
        items = sorted(
            (author for author in self.store.authors.values() if needle in author.name.casefold()),
            key=lambda author: author.name,
        )
        return items[page.offset : page.offset + page.size], len(items)

    def get(self, author_id: int) -> AuthorRecord:
        author = self.store.authors.get(author_id)
        if author is None:
            raise NotFoundError("Автор не найден")
        return author

    def _ensure_unique(self, name: str, exclude_id: int | None = None) -> None:
        if any(a.name.casefold() == name.casefold() and a.id != exclude_id for a in self.store.authors.values()):
            raise ConflictError("Автор с таким именем уже существует")

    def create(self, payload: AuthorCreate) -> AuthorRecord:
        self._ensure_unique(payload.name)
        author = AuthorRecord(id=self.store.next_author_id(), name=payload.name)
        self.store.authors[author.id] = author
        return author

    def update(self, author_id: int, payload: AuthorUpdate) -> AuthorRecord:
        author = self.get(author_id)
        if payload.name is not None:
            self._ensure_unique(payload.name, exclude_id=author_id)
            author = replace(author, name=payload.name)
            self.store.authors[author_id] = author
        return author

    def delete(self, author_id: int) -> None:
        self.get(author_id)
        if any(book.author_id == author_id for book in self.store.books.values()):
            raise ConflictError("Нельзя удалить автора, у которого есть книги")
        del self.store.authors[author_id]
