from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="BOOKNEST_", env_file=".env", extra="ignore")

    app_name: str = "BookNest API"
    version: str = "1.0.0"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = ["http://localhost:5173"]
    database_url: str = "postgresql+psycopg://postgres@localhost:5432/booknest"
    sql_echo: bool = False
    secret_key: SecretStr
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = Field(default=20, ge=15, le=30)
    refresh_token_days: int = Field(default=7, ge=1, le=7)
    max_page_size: int = 50


@lru_cache
def get_settings() -> Settings:
    return Settings()
