import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.core.errors import register_error_handlers
from app.core.logging import log_requests
from app.repositories.memory import MemoryStore
from app.routers import authors, books, health

DESCRIPTION = """
REST API книжного клуба BookNest: книги и авторы.

* Все ответы со списками — конверт `{items, total, page, size}`.
* Ошибки — `{"detail": "..."}`; ошибки валидации (422) — список `detail[]` с полями `loc`, `msg`, `type`.
"""


def create_app() -> FastAPI:
    settings = get_settings()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    app = FastAPI(title=settings.app_name, version=settings.version, description=DESCRIPTION)
    app.state.store = MemoryStore.from_seed(settings.seed_path)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "Authorization"],
    )
    app.middleware("http")(log_requests)
    register_error_handlers(app)
    app.include_router(health.router)
    for router in (books.router, authors.router):
        app.include_router(router, prefix=settings.api_prefix)
    return app


app = create_app()
