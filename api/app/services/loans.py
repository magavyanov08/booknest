from collections.abc import Sequence

from sqlalchemy import Row
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, FieldError, NotFoundError
from app.core.pagination import Pagination
from app.models import Loan
from app.repositories.books import BookRepository
from app.repositories.loans import LoanRepository
from app.schemas.loan import LoanCreate, LoanReturn


class LoanService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.loans = LoanRepository(session)
        self.books = BookRepository(session)

    def list(self, page: Pagination, user_id: int | None, active: bool | None) -> tuple[Sequence[Loan], int]:
        return self.loans.list(page, user_id, active)

    def get(self, loan_id: int) -> Loan:
        loan = self.loans.get(loan_id)
        if loan is None:
            raise NotFoundError("Выдача не найдена")
        return loan

    def issue(self, payload: LoanCreate) -> Loan:
        try:
            book = self.books.get_for_update(payload.book_id)
            if book is None:
                raise FieldError("book_id", "Книга не найдена")
            user = self.loans.get_user(payload.user_id)
            if user is None or not user.is_active:
                raise FieldError("user_id", "Читатель не найден")
            if book.copies_available < 1:
                raise ConflictError("Свободных экземпляров этой книги нет")
            if self.loans.active_exists(book.id, user.id):
                raise ConflictError("У читателя уже есть экземпляр этой книги")
            book.copies_available -= 1
            loan = Loan(book_id=book.id, user_id=user.id, issued_at=payload.issued_at, due_at=payload.due_at)
            self.loans.add(loan)
            self.session.commit()
        except Exception:
            self.session.rollback()
            raise
        return self.get(loan.id)

    def return_book(self, loan_id: int, payload: LoanReturn) -> Loan:
        try:
            loan = self.loans.get(loan_id, for_update=True)
            if loan is None:
                raise NotFoundError("Выдача не найдена")
            if loan.returned_at is not None:
                raise ConflictError("Книга по этой выдаче уже возвращена")
            if payload.returned_at < loan.issued_at:
                raise FieldError("returned_at", "Дата возврата раньше даты выдачи")
            book = self.books.get_for_update(loan.book_id)
            if book is not None:
                book.copies_available += 1
            loan.returned_at = payload.returned_at
            self.session.commit()
        except Exception:
            self.session.rollback()
            raise
        return self.get(loan_id)

    def overdue(self, page: Pagination) -> tuple[Sequence[Row[tuple[object, ...]]], int]:
        return self.loans.overdue(page)
