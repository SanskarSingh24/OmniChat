"""Stateless FastAPI rate-limiter dependency backed by Supabase RPC."""

from collections.abc import Callable, Coroutine
import logging
from typing import Any

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth import dependencies as auth_dependencies
from app.core.config import get_settings
from app.database.supabase_client import SupabaseRestClient

logger = logging.getLogger("omnichat.security.rate_limiter")

_optional_bearer = HTTPBearer(auto_error=False)


def get_rate_limit_client() -> SupabaseRestClient:
    """Provide a SupabaseRestClient for rate-limit RPC calls (overridable in tests)."""
    return SupabaseRestClient()


def _resolve_identifier(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None,
) -> str:
    if (
        credentials is not None
        and credentials.scheme.lower() == "bearer"
        and credentials.credentials
    ):
        try:
            user = auth_dependencies.verify_supabase_jwt(credentials.credentials)
            return user.id
        except Exception:
            pass

    if request.client and request.client.host:
        return request.client.host
    return "anonymous"


def rate_limit(
    scope: str,
    limit: int,
    window_seconds: int,
) -> Callable[..., Coroutine[Any, Any, None]]:
    """Create a FastAPI dependency enforcing `limit` requests per `window_seconds`."""

    async def _rate_limit_dependency(
        request: Request,
        credentials: HTTPAuthorizationCredentials | None = Depends(_optional_bearer),
        client: SupabaseRestClient = Depends(get_rate_limit_client),
    ) -> None:
        settings = get_settings()
        if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
            logger.debug(
                "Rate limiter skipped for scope=%s (service role not configured).",
                scope,
            )
            return

        identifier = _resolve_identifier(request, credentials)
        key = f"{scope}:{identifier}"

        try:
            result = await client.rpc(
                "check_rate_limit",
                {
                    "p_key": key,
                    "p_limit": limit,
                    "p_window_seconds": window_seconds,
                },
                use_service_role=True,
            )
        except Exception as exc:
            logger.warning(
                "Rate limiter failing open for scope=%s (%s)",
                scope,
                type(exc).__name__,
            )
            return

        row = result[0] if isinstance(result, list) and result else result
        if not isinstance(row, dict):
            return

        if row.get("allowed") is False:
            retry_after = row.get("retry_after_seconds")
            retry_val = (
                int(retry_after)
                if isinstance(retry_after, (int, float)) and retry_after > 0
                else window_seconds
            )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "error": {
                        "code": "rate_limit_exceeded",
                        "message": "Rate limit exceeded. Please try again shortly.",
                    }
                },
                headers={"Retry-After": str(retry_val)},
            )

    return _rate_limit_dependency
