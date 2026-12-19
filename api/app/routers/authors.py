from typing import Annotated

from fastapi import APIRouter, Query, Response, status

from app.core.pagination import PaginationDep
from app.dependencies import AuthorRepoDep, BookFiltersDep, BookRepoDep
from app.schemas.author import AuthorCreate, AuthorRead, AuthorUpdate
from app.schemas.book import BookRead
from app.schemas.common import VALIDATION_ERROR, Page, error

router = APIRouter(prefix="/authors", tags=["authors"])

NOT_FOUND = error(404, "Автор не найден")


@router.get("", response_model=Page[AuthorRead], status_code=status.HTTP_200_OK, summary="Список авторов")
def list_authors(
    repo: AuthorRepoDep,
    page: PaginationDep,
    q: Annotated[str, Query(max_length=100, description="Подстрока имени")] = "",
) -> dict[str, object]:
    items, total = repo.list(q, page)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.get("/{author_id}", response_model=AuthorRead, status_code=status.HTTP_200_OK, responses=NOT_FOUND)
def get_author(author_id: int, repo: AuthorRepoDep) -> object:
    return repo.get(author_id)


@router.get(
    "/{author_id}/books",
    response_model=Page[BookRead],
    status_code=status.HTTP_200_OK,
    responses=NOT_FOUND,
    summary="Книги автора",
)
def list_author_books(
    author_id: int,
    authors: AuthorRepoDep,
    books: BookRepoDep,
    filters: BookFiltersDep,
    page: PaginationDep,
) -> dict[str, object]:
    authors.get(author_id)
    items, total = books.list(filters, page, author_id=author_id)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.post(
    "",
    response_model=AuthorRead,
    status_code=status.HTTP_201_CREATED,
    responses={**error(409, "Автор с таким именем уже существует"), **VALIDATION_ERROR},
)
def create_author(payload: AuthorCreate, repo: AuthorRepoDep) -> object:
    return repo.create(payload)


@router.patch("/{author_id}", response_model=AuthorRead, status_code=status.HTTP_200_OK, responses=NOT_FOUND)
def update_author(author_id: int, payload: AuthorUpdate, repo: AuthorRepoDep) -> object:
    return repo.update(author_id, payload)


@router.delete(
    "/{author_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={**NOT_FOUND, **error(409, "Нельзя удалить автора, у которого есть книги")},
)
def delete_author(author_id: int, repo: AuthorRepoDep) -> Response:
    repo.delete(author_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
