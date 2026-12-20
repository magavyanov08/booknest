from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Query
from fastapi.security import OAuth2PasswordBearer

from app.core.errors import ForbiddenError, NotFoundError, UnauthorizedError
from app.db import DbSession
from app.models import Loan, User
from app.schemas.book import BookFilters, Genre, SortField
from app.services.auth import AuthService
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


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token", auto_error=False)


def get_current_user(session: DbSession, token: Annotated[str | None, Depends(oauth2_scheme)]) -> User:
    if not token:
        raise UnauthorizedError("Требуется вход")
    return AuthService(session).user_from_access_token(token)


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(*roles: str) -> Callable[[User], User]:
    def checker(user: CurrentUser) -> User:
        if user.role not in roles:
            raise ForbiddenError("Недостаточно прав для этого действия")
        return user

    return checker


Librarian = Annotated[User, Depends(require_role("librarian"))]


def get_owned_loan(loan_id: int, user: CurrentUser, service: LoanServiceDep) -> Loan:
    loan = service.get(loan_id)
    if user.role != "librarian" and loan.user_id != user.id:
        raise NotFoundError("Выдача не найдена")
    return loan


OwnedLoan = Annotated[Loan, Depends(get_owned_loan)]
