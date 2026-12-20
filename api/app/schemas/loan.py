from datetime import date
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

MAX_LOAN_DAYS = 60


class LoanCreate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={"examples": [{"book_id": 7, "due_at": "2027-01-15"}]},
    )

    book_id: int = Field(ge=1)
    user_id: int | None = Field(
        default=None, ge=1, description="Читатель; участник может не указывать — выдача оформляется на него"
    )
    issued_at: date = Field(default_factory=date.today)
    due_at: date

    @model_validator(mode="after")
    def check_period(self) -> Self:
        days = (self.due_at - self.issued_at).days
        if days <= 0:
            raise ValueError("Дата возврата должна быть позже даты выдачи")
        if days > MAX_LOAN_DAYS:
            raise ValueError(f"Срок выдачи не может превышать {MAX_LOAN_DAYS} дней")
        return self


class LoanReturn(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{"returned_at": "2026-12-20"}]})

    returned_at: date = Field(default_factory=date.today)


class LoanBook(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str


class LoanRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    book: LoanBook
    user_id: int
    issued_at: date
    due_at: date
    returned_at: date | None


class OverdueLoan(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    loan_id: int
    book_id: int
    title: str
    user_id: int
    full_name: str | None
    ticket_number: int | None
    issued_at: date
    due_at: date
    days_overdue: int
