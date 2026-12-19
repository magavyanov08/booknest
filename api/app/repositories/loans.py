from collections.abc import Sequence
from datetime import date

from sqlalchemy import Row, exists, func, select, text
from sqlalchemy.orm import Session, selectinload

from app.core.pagination import Pagination
from app.models import Loan, User


class LoanRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def list(self, page: Pagination, user_id: int | None, active: bool | None) -> tuple[Sequence[Loan], int]:
        query = select(Loan)
        if user_id is not None:
            query = query.where(Loan.user_id == user_id)
        if active is True:
            query = query.where(Loan.returned_at.is_(None))
        if active is False:
            query = query.where(Loan.returned_at.is_not(None))
        total = self.session.scalar(select(func.count()).select_from(query.subquery())) or 0
        query = query.options(selectinload(Loan.book)).order_by(Loan.issued_at.desc(), Loan.id.desc())
        return self.session.scalars(query.offset(page.offset).limit(page.size)).all(), total

    def get(self, loan_id: int, for_update: bool = False) -> Loan | None:
        query = select(Loan).where(Loan.id == loan_id).options(selectinload(Loan.book))
        if for_update:
            query = query.with_for_update(of=Loan)
        return self.session.scalar(query)

    def active_exists(self, book_id: int, user_id: int) -> bool:
        query = exists().where(Loan.book_id == book_id, Loan.user_id == user_id, Loan.returned_at.is_(None))
        return self.session.scalar(select(query)) or False

    def get_user(self, user_id: int) -> User | None:
        return self.session.get(User, user_id)

    def add(self, loan: Loan) -> None:
        self.session.add(loan)

    def overdue(self, page: Pagination) -> tuple[Sequence[Row[tuple[object, ...]]], int]:
        total = self.session.scalar(text("SELECT count(*) FROM overdue_loans")) or 0
        rows = self.session.execute(
            text("SELECT * FROM overdue_loans ORDER BY days_overdue DESC, loan_id LIMIT :limit OFFSET :offset"),
            {"limit": page.size, "offset": page.offset},
        ).all()
        return rows, total

    def today(self) -> date:
        return self.session.scalar(select(func.current_date())) or date.today()
