from typing import Annotated

from fastapi import Depends, Query

from app.db import DbSession
from app.schemas.book import BookFilters, Genre, SortField
from app.services.authors import AuthorService
from app.services.books import BookService
from app.services.loans import LoanService


def get_book_service(session: DbSession) -> BookService:
    return BookService(session)


def get_author_service(session: DbSession) -> AuthorService:
    return AuthorService(session)


def get_loan_service(session: DbSession) -> LoanService:
    return LoanService(session)


BookServiceDep = Annotated[BookService, Depends(get_book_service)]
AuthorServiceDep = Annotated[AuthorService, Depends(get_author_service)]
LoanServiceDep = Annotated[LoanService, Depends(get_loan_service)]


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
