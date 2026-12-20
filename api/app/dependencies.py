from typing import Annotated

from fastapi import Depends, Query, Request

from app.repositories.memory import AuthorRepository, BookRepository, MemoryStore
from app.schemas.book import BookFilters, Genre, SortField


def get_store(request: Request) -> MemoryStore:
    store: MemoryStore = request.app.state.store
    return store


StoreDep = Annotated[MemoryStore, Depends(get_store)]


def get_book_repository(store: StoreDep) -> BookRepository:
    return BookRepository(store)


def get_author_repository(store: StoreDep) -> AuthorRepository:
    return AuthorRepository(store)


BookRepoDep = Annotated[BookRepository, Depends(get_book_repository)]
AuthorRepoDep = Annotated[AuthorRepository, Depends(get_author_repository)]


def book_filters(
    q: Annotated[str, Query(max_length=100, description="Подстрока названия или имени автора")] = "",
    genre: Annotated[Genre | None, Query(description="Жанр")] = None,
    available_only: Annotated[bool, Query(description="Только книги со свободными экземплярами")] = False,
    sort: Annotated[
        list[SortField] | None,
        Query(description="Сортировка, можно несколько: sort=-year&sort=title"),
    ] = None,
) -> BookFilters:
    return BookFilters(q=q, genre=genre, available_only=available_only, sort=sort or ["title"])


BookFiltersDep = Annotated[BookFilters, Depends(book_filters)]
