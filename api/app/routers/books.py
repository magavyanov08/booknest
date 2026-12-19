from fastapi import APIRouter, Response, status

from app.core.pagination import PaginationDep
from app.dependencies import BookFiltersDep, BookRepoDep
from app.schemas.book import BookCreate, BookRead, BookUpdate
from app.schemas.common import VALIDATION_ERROR, Page, error

router = APIRouter(prefix="/books", tags=["books"])

NOT_FOUND = error(404, "Книга не найдена")
CONFLICT = error(409, "Книга с таким ISBN уже существует")


@router.get("", response_model=Page[BookRead], status_code=status.HTTP_200_OK, summary="Список книг")
def list_books(repo: BookRepoDep, filters: BookFiltersDep, page: PaginationDep) -> dict[str, object]:
    """Поиск по названию и автору, фильтр по жанру и наличию, сортировка и пагинация."""
    items, total = repo.list(filters, page)
    return {"items": items, "total": total, "page": page.page, "size": page.size}


@router.get("/{book_id}", response_model=BookRead, status_code=status.HTTP_200_OK, responses=NOT_FOUND, summary="Книга")
def get_book(book_id: int, repo: BookRepoDep) -> dict[str, object]:
    return repo.get(book_id)


@router.post(
    "",
    response_model=BookRead,
    status_code=status.HTTP_201_CREATED,
    responses={**CONFLICT, **VALIDATION_ERROR},
    summary="Добавить книгу",
)
def create_book(payload: BookCreate, repo: BookRepoDep) -> dict[str, object]:
    """422 — нарушение ограничений (в том числе контрольная цифра ISBN и «доступно ≤ всего»), 409 — дубликат ISBN."""
    return repo.create(payload)


@router.patch(
    "/{book_id}",
    response_model=BookRead,
    status_code=status.HTTP_200_OK,
    responses={**NOT_FOUND, **CONFLICT, **VALIDATION_ERROR},
    summary="Изменить книгу",
)
def update_book(book_id: int, payload: BookUpdate, repo: BookRepoDep) -> dict[str, object]:
    """Изменяются только переданные поля."""
    return repo.update(book_id, payload)


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND, summary="Удалить книгу")
def delete_book(book_id: int, repo: BookRepoDep) -> Response:
    repo.delete(book_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
