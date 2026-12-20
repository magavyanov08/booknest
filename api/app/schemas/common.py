from typing import Any

from pydantic import BaseModel, Field


class Page[T](BaseModel):
    items: list[T]
    total: int = Field(ge=0, description="Всего записей, подходящих под фильтр")
    page: int = Field(ge=1)
    size: int = Field(ge=1)


class ErrorResponse(BaseModel):
    detail: str = Field(description="Сообщение об ошибке")


class ValidationIssue(BaseModel):
    type: str
    loc: list[str | int]
    msg: str


class ValidationErrorResponse(BaseModel):
    detail: list[ValidationIssue]


def error(status_code: int, description: str) -> dict[int | str, dict[str, Any]]:
    return {
        status_code: {
            "model": ErrorResponse,
            "description": description,
            "content": {"application/json": {"example": {"detail": description}}},
        }
    }


VALIDATION_ERROR: dict[int | str, dict[str, Any]] = {
    422: {
        "model": ValidationErrorResponse,
        "description": "Нарушены ограничения полей",
        "content": {
            "application/json": {
                "example": {
                    "detail": [
                        {"type": "value_error", "loc": ["body", "isbn"], "msg": "Неверная контрольная цифра ISBN"}
                    ]
                }
            }
        },
    }
}


AUTH_ERRORS: dict[int | str, dict[str, Any]] = {
    **error(401, "Требуется вход"),
    **error(403, "Недостаточно прав для этого действия"),
}
