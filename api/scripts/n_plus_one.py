import sys

from sqlalchemy import event, select
from sqlalchemy.orm import Session, lazyload

from app.core.pagination import Pagination
from app.db import engine
from app.models import Book, BookGenre
from app.repositories.books import BookRepository
from app.schemas.book import BookFilters

statements: list[str] = []


@event.listens_for(engine, "before_cursor_execute")
def collect(_conn: object, _cursor: object, statement: str, *_args: object) -> None:
    statements.append(" ".join(statement.split()))


def report(title: str) -> None:
    print(f"== {title}: {len(statements)} SQL-запросов")
    for number, statement in enumerate(statements, 1):
        print(f"{number:>3}. {statement[:150]}")
    print()
    statements.clear()


def naive(session: Session) -> None:
    query = select(Book).order_by(Book.title).limit(20)
    query = query.options(lazyload(Book.author), lazyload(Book.genre_links).lazyload(BookGenre.genre))
    for book in session.scalars(query):
        _ = (book.author.name, [link.genre.slug for link in book.genre_links])


def eager(session: Session) -> None:
    books, _ = BookRepository(session).list(BookFilters(), Pagination(page=1, size=20))
    for book in books:
        _ = (book.author.name, book.genres)


with Session(engine) as session:
    naive(session)
report("Без жадной загрузки (lazyload)")

with Session(engine) as session:
    eager(session)
report("Репозиторий: selectinload для автора и жанров")
sys.exit(0)
