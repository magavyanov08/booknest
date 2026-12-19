from typing import Annotated

from fastapi import APIRouter, Query, status

from app.core.pagination import PaginationDep
from app.dependencies import LoanServiceDep
from app.schemas.common import VALIDATION_ERROR, Page, error
from app.schemas.loan import LoanCreate, LoanRead, LoanReturn, OverdueLoan

router = APIRouter(tags=["loans"])

NOT_FOUND = error(404, "Выдача не найдена")


@router.get("/loans", response_model=Page[LoanRead], status_code=status.HTTP_200_OK, summary="Выдачи")
def list_loans(
    service: LoanServiceDep,
    page: PaginationDep,
    user_id: Annotated[int | None, Query(ge=1, description="Только выдачи читателя")] = None,
    active: Annotated[bool | None, Query(description="true — на руках, false — возвращённые")] = None,
) -> dict[str, object]:
    items, total = service.list(page, user_id, active)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.get("/loans/{loan_id}", response_model=LoanRead, status_code=status.HTTP_200_OK, responses=NOT_FOUND)
def get_loan(loan_id: int, service: LoanServiceDep) -> object:
    return service.get(loan_id)


@router.post(
    "/loans",
    response_model=LoanRead,
    status_code=status.HTTP_201_CREATED,
    responses={**error(409, "Свободных экземпляров этой книги нет"), **VALIDATION_ERROR},
    summary="Выдать книгу",
)
def issue_loan(payload: LoanCreate, service: LoanServiceDep) -> object:
    """Одна транзакция: строка книги блокируется (SELECT … FOR UPDATE), проверяется наличие, счётчик уменьшается."""
    return service.issue(payload)


@router.patch(
    "/loans/{loan_id}",
    response_model=LoanRead,
    status_code=status.HTTP_200_OK,
    responses={**NOT_FOUND, **error(409, "Книга по этой выдаче уже возвращена"), **VALIDATION_ERROR},
    summary="Отметить возврат",
)
def return_loan(loan_id: int, payload: LoanReturn, service: LoanServiceDep) -> object:
    return service.return_book(loan_id, payload)


@router.get(
    "/reports/overdue-loans",
    response_model=Page[OverdueLoan],
    status_code=status.HTTP_200_OK,
    summary="Просроченные выдачи (представление overdue_loans)",
)
def overdue_loans(service: LoanServiceDep, page: PaginationDep) -> dict[str, object]:
    items, total = service.overdue(page)
    return {"items": items, "total": total, "page": page.page, "size": page.size}
