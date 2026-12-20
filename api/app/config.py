from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="BOOKNEST_", env_file=".env", extra="ignore")

    app_name: str = "BookNest API"
    version: str = "1.0.0"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = ["http://localhost:5173"]
    database_url: str = "postgresql+psycopg://postgres@localhost:5432/booknest"
    sql_echo: bool = False
    max_page_size: int = 50


@lru_cache
def get_settings() -> Settings:
    return Settings()
