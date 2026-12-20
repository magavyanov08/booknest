from typing import Annotated

from fastapi import APIRouter, Query, status

from app.core.pagination import PaginationDep
from app.dependencies import CurrentUser, Librarian, LoanServiceDep, OwnedLoan
from app.schemas.common import AUTH_ERRORS, VALIDATION_ERROR, Page, error
from app.schemas.loan import LoanCreate, LoanRead, LoanReturn, OverdueLoan

router = APIRouter(tags=["loans"], responses=error(401, "Требуется вход"))

NOT_FOUND = error(404, "Выдача не найдена")


@router.get("/loans", response_model=Page[LoanRead], status_code=status.HTTP_200_OK, summary="Выдачи")
def list_loans(
    user: CurrentUser,
    service: LoanServiceDep,
    page: PaginationDep,
    user_id: Annotated[int | None, Query(ge=1, description="Только выдачи читателя (для библиотекаря)")] = None,
    active: Annotated[bool | None, Query(description="true — на руках, false — возвращённые")] = None,
) -> dict[str, object]:
    """Участник видит только свои выдачи, библиотекарь — все."""
    reader = user_id if user.role == "librarian" else user.id
    items, total = service.list(page, reader, active)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.get("/loans/{loan_id}", response_model=LoanRead, status_code=status.HTTP_200_OK, responses=NOT_FOUND)
def get_loan(loan: OwnedLoan) -> object:
    """Чужая выдача для участника выглядит как несуществующая: 404, а не 403."""
    return loan


@router.post(
    "/loans",
    response_model=LoanRead,
    status_code=status.HTTP_201_CREATED,
    responses={**error(409, "Свободных экземпляров этой книги нет"), **VALIDATION_ERROR, **AUTH_ERRORS},
    summary="Выдать книгу",
)
def issue_loan(payload: LoanCreate, user: CurrentUser, service: LoanServiceDep) -> object:
    """Одна транзакция: строка книги блокируется (SELECT … FOR UPDATE), проверяется наличие, счётчик уменьшается."""
    return service.issue(payload, user)


@router.patch(
    "/loans/{loan_id}",
    response_model=LoanRead,
    status_code=status.HTTP_200_OK,
    responses={**NOT_FOUND, **error(409, "Книга по этой выдаче уже возвращена"), **VALIDATION_ERROR},
    summary="Отметить возврат",
)
def return_loan(loan: OwnedLoan, payload: LoanReturn, service: LoanServiceDep) -> object:
    return service.return_book(loan.id, payload)


@router.get(
    "/reports/overdue-loans",
    response_model=Page[OverdueLoan],
    status_code=status.HTTP_200_OK,
    responses=AUTH_ERRORS,
    summary="Просроченные выдачи (представление overdue_loans)",
)
def overdue_loans(_: Librarian, service: LoanServiceDep, page: PaginationDep) -> dict[str, object]:
    items, total = service.overdue(page)
    return {"items": items, "total": total, "page": page.page, "size": page.size}
