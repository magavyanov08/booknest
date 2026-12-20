from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, ValidationInfo, field_validator

from app.schemas.author import AuthorRef

Genre = Literal["classic", "sci-fi", "fantasy", "dystopia", "detective"]
SortField = Literal["title", "-title", "year", "-year", "rating", "-rating"]

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Isbn = Annotated[str, StringConstraints(pattern=r"^\d{13}$")]
Year = Annotated[int, Field(ge=1450)]
Pages = Annotated[int, Field(ge=1, le=5000)]
CopiesTotal = Annotated[int, Field(ge=1, le=100)]
CopiesAvailable = Annotated[int, Field(ge=0, le=100)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]

BOOK_EXAMPLE = {
    "title": "Пикник на обочине",
    "isbn": "9785170000012",
    "year": 1972,
    "genre": "sci-fi",
    "author_id": 9,
    "pages": 256,
    "copies_total": 2,
    "copies_available": 1,
    "description": "Сталкер Рэдрик Шухарт ходит в Зону за артефактами.",
}


def isbn_checksum_ok(isbn: str) -> bool:
    digits = [int(char) for char in isbn]
    total = sum(digit * (1 if index % 2 == 0 else 3) for index, digit in enumerate(digits[:12]))
    return (10 - total % 10) % 10 == digits[12]


def check_isbn(value: str | None) -> str | None:
    if value is not None and not isbn_checksum_ok(value):
        raise ValueError("Неверная контрольная цифра ISBN")
    return value


def check_year(value: int | None) -> int | None:
    if value is not None and value > date.today().year:
        raise ValueError(f"Год издания не может быть позже {date.today().year}")
    return value


class BookCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [BOOK_EXAMPLE]})

    title: Title
    isbn: Isbn
    year: Year
    genre: Genre
    author_id: int = Field(ge=1)
    pages: Pages
    copies_total: CopiesTotal
    copies_available: CopiesAvailable
    description: Description = ""

    _isbn = field_validator("isbn")(check_isbn)
    _year = field_validator("year")(check_year)

    @field_validator("copies_available")
    @classmethod
    def available_not_above_total(cls, value: int, info: ValidationInfo) -> int:
        total = info.data.get("copies_total")
        if isinstance(total, int) and value > total:
            raise ValueError("Доступных экземпляров не может быть больше, чем всего")
        return value


class BookUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{"pages": 300, "copies_total": 3}]})

    title: Title | None = None
    isbn: Isbn | None = None
    year: Year | None = None
    genre: Genre | None = None
    author_id: int | None = Field(default=None, ge=1)
    pages: Pages | None = None
    copies_total: CopiesTotal | None = None
    copies_available: CopiesAvailable | None = None
    description: Description | None = None

    _isbn = field_validator("isbn")(check_isbn)
    _year = field_validator("year")(check_year)


class BookRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    isbn: str
    year: int
    genre: Genre
    genres: list[Genre] = Field(description="Все жанры книги, основной первым")
    author: AuthorRef
    pages: int
    copies_total: int
    copies_available: int
    rating: float | None
    description: str


class BookFilters(BaseModel):
    q: str = ""
    genre: Genre | None = None
    available_only: bool = False
    sort: list[SortField] = ["title"]
