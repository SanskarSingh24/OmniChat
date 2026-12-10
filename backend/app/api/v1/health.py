"""Health check endpoint for OmniChat API."""

from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import get_settings

router = APIRouter()


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Return service liveness metadata."""
    settings = get_settings()
    return {
        "status": "ok",
        "service": "omnichat-api",
        "version": settings.APP_VERSION,
        "environment": settings.APP_ENV,
        "python_version": "3.12",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
