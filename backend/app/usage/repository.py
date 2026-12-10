"""Best-effort repository for recording per-user inference telemetry in `usage_logs`."""

import logging
from typing import Any, Literal

from app.database.supabase_client import SupabaseRestClient

logger = logging.getLogger("omnichat.usage.repository")

UsageStatus = Literal["success", "error", "recovered"]


class UsageRepository:
    """User-scoped telemetry writer for `public.usage_logs`."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def log_usage(
        self,
        *,
        user_id: str,
        access_token: str,
        provider_id: str,
        model_id: str,
        access_mode: Literal["local", "cloud"] = "cloud",
        status: UsageStatus,
        error_category: str | None = None,
        recovered_to_model_id: str | None = None,
        latency_ms: int | None = None,
        prompt_tokens: int | None = None,
        completion_tokens: int | None = None,
    ) -> None:
        """Persist a usage log row best-effort; never fail active chat streams."""
        payload = {
            "user_id": user_id,
            "provider_id": provider_id,
            "model_id": model_id,
            "access_mode": access_mode,
            "status": status,
            "error_category": error_category,
            "recovered_to_model_id": recovered_to_model_id,
            "latency_ms": latency_ms,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
        }
        try:
            await self._client.insert(
                "usage_logs",
                json_body=payload,
                access_token=access_token,
            )
        except Exception as exc:
            logger.warning(
                "Non-fatal failure recording usage_logs for model=%s: %s",
                model_id,
                type(exc).__name__,
            )

    async def list_usage_logs(
        self,
        *,
        user_id: str,
        access_token: str,
        since_iso: str,
    ) -> list[dict[str, Any]]:
        """Fetch user-scoped `public.usage_logs` entries since `since_iso`."""
        return await self._client.select(
            "usage_logs",
            params={
                "user_id": f"eq.{user_id}",
                "created_at": f"gte.{since_iso}",
                "select": "*",
                "order": "created_at.desc",
            },
            access_token=access_token,
        )
