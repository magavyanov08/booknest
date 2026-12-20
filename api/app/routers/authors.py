from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status

from app.core.pagination import PaginationDep
from app.dependencies import AuthorServiceDep, BookFiltersDep, BookServiceDep, require_role
from app.schemas.author import AuthorCreate, AuthorRead, AuthorUpdate
from app.schemas.book import BookRead
from app.schemas.common import AUTH_ERRORS, VALIDATION_ERROR, Page, error

LIBRARIAN_ONLY = [Depends(require_role("librarian"))]

router = APIRouter(prefix="/authors", tags=["authors"])

NOT_FOUND = error(404, "Автор не найден")


@router.get("", response_model=Page[AuthorRead], status_code=status.HTTP_200_OK, summary="Список авторов")
def list_authors(
    service: AuthorServiceDep,
    page: PaginationDep,
    q: Annotated[str, Query(max_length=100, description="Подстрока имени")] = "",
) -> dict[str, object]:
    items, total = service.list(q, page)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.get("/{author_id}", response_model=AuthorRead, status_code=status.HTTP_200_OK, responses=NOT_FOUND)
def get_author(author_id: int, service: AuthorServiceDep) -> object:
    return service.get(author_id)


@router.get(
    "/{author_id}/books",
    response_model=Page[BookRead],
    status_code=status.HTTP_200_OK,
    responses=NOT_FOUND,
    summary="Книги автора",
)
def list_author_books(
    author_id: int,
    books: BookServiceDep,
    filters: BookFiltersDep,
    page: PaginationDep,
) -> dict[str, object]:
    items, total = books.list(filters, page, author_id=author_id)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.post(
    "",
    dependencies=LIBRARIAN_ONLY,
    response_model=AuthorRead,
    status_code=status.HTTP_201_CREATED,
    responses={**error(409, "Автор с таким именем уже существует"), **VALIDATION_ERROR, **AUTH_ERRORS},
)
def create_author(payload: AuthorCreate, service: AuthorServiceDep) -> object:
    return service.create(payload)


@router.patch(
    "/{author_id}",
    dependencies=LIBRARIAN_ONLY,
    response_model=AuthorRead,
    status_code=status.HTTP_200_OK,
    responses=NOT_FOUND,
)
def update_author(author_id: int, payload: AuthorUpdate, service: AuthorServiceDep) -> object:
    return service.update(author_id, payload)


@router.delete(
    "/{author_id}",
    dependencies=LIBRARIAN_ONLY,
    status_code=status.HTTP_204_NO_CONTENT,
    responses={**NOT_FOUND, **error(409, "Нельзя удалить автора, у которого есть книги"), **AUTH_ERRORS},
)
def delete_author(author_id: int, service: AuthorServiceDep) -> Response:
    service.delete(author_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
