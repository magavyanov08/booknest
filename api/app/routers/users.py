from typing import Annotated, Literal

from fastapi import APIRouter, Query, status

from app.core.pagination import PaginationDep
from app.db import DbSession
from app.dependencies import Librarian
from app.repositories.users import UserRepository
from app.schemas.auth import UserRead
from app.schemas.common import AUTH_ERRORS, Page
from app.services.auth import to_user_read

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=Page[UserRead], status_code=status.HTTP_200_OK, responses=AUTH_ERRORS)
def list_users(
    _: Librarian,
    session: DbSession,
    page: PaginationDep,
    role: Annotated[Literal["member", "librarian"] | None, Query(description="Фильтр по роли")] = None,
) -> dict[str, object]:
    """Читатели для формы выдачи; доступно только библиотекарю."""
    items, total = UserRepository(session).list(page, role)
    return {"items": [to_user_read(user) for user in items], "total": total, "page": page.page, "size": page.size}
