"""FastAPI application entrypoint for OmniChat API."""

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.logging import configure_logging

settings = get_settings()
configure_logging(
    level=logging.INFO if settings.APP_ENV == "production" else logging.DEBUG
)
logger = logging.getLogger("omnichat.main")

app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return a sanitized HTTP 500 JSON payload without leaking stack traces."""
    if settings.APP_ENV == "production":
        logger.error(
            "Unhandled exception on %s %s (%s)",
            request.method,
            request.url.path,
            type(exc).__name__,
        )
    else:
        logger.exception(
            "Unhandled exception on %s %s",
            request.method,
            request.url.path,
        )

    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "internal_server_error",
                "message": "An unexpected error occurred.",
            }
        },
    )


@app.get("/")
async def root() -> dict[str, str]:
    """Return root service discovery links."""
    return {
        "service": "OmniChat API",
        "docs": "/docs",
        "health": "/api/v1/health",
    }


app.include_router(api_router, prefix="/api/v1")
