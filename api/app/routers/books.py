from fastapi import APIRouter, Depends, Response, status

from app.core.pagination import PaginationDep
from app.dependencies import BookFiltersDep, BookServiceDep, require_role
from app.schemas.book import BookCreate, BookRead, BookUpdate
from app.schemas.common import AUTH_ERRORS, VALIDATION_ERROR, Page, error

LIBRARIAN_ONLY = [Depends(require_role("librarian"))]

router = APIRouter(prefix="/books", tags=["books"])

NOT_FOUND = error(404, "Книга не найдена")
CONFLICT = error(409, "Книга с таким ISBN уже существует")


@router.get("", response_model=Page[BookRead], status_code=status.HTTP_200_OK, summary="Список книг")
def list_books(service: BookServiceDep, filters: BookFiltersDep, page: PaginationDep) -> object:
    """Поиск по названию и автору, фильтр по жанру и наличию, сортировка и пагинация."""
    items, total = service.list(filters, page)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.get("/{book_id}", response_model=BookRead, status_code=status.HTTP_200_OK, responses=NOT_FOUND, summary="Книга")
def get_book(book_id: int, service: BookServiceDep) -> object:
    return service.get(book_id)


@router.post(
    "",
    dependencies=LIBRARIAN_ONLY,
    response_model=BookRead,
    status_code=status.HTTP_201_CREATED,
    responses={**CONFLICT, **VALIDATION_ERROR, **AUTH_ERRORS},
    summary="Добавить книгу",
)
def create_book(payload: BookCreate, service: BookServiceDep) -> object:
    """422 — нарушение ограничений (в том числе контрольная цифра ISBN и «доступно ≤ всего»), 409 — дубликат ISBN."""
    return service.create(payload)


@router.patch(
    "/{book_id}",
    dependencies=LIBRARIAN_ONLY,
    response_model=BookRead,
    status_code=status.HTTP_200_OK,
    responses={**NOT_FOUND, **CONFLICT, **VALIDATION_ERROR, **AUTH_ERRORS},
    summary="Изменить книгу",
)
def update_book(book_id: int, payload: BookUpdate, service: BookServiceDep) -> object:
    """Изменяются только переданные поля."""
    return service.update(book_id, payload)


@router.delete(
    "/{book_id}",
    dependencies=LIBRARIAN_ONLY,
    status_code=status.HTTP_204_NO_CONTENT,
    responses={**NOT_FOUND, **error(409, "Нельзя удалить книгу, у которой есть история выдач"), **AUTH_ERRORS},
    summary="Удалить книгу",
)
def delete_book(book_id: int, service: BookServiceDep) -> Response:
    service.delete(book_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
