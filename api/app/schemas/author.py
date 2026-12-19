from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

AuthorName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]


class AuthorCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{"name": "Фрэнк Герберт"}]})

    name: AuthorName


class AuthorUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: AuthorName | None = None


class AuthorRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class AuthorRef(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str = Field(description="Имя автора")
