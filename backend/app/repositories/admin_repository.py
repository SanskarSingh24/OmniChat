"""Service-role repository for Admin Control Panel and Audit Logging."""

from datetime import datetime, timezone
from typing import Any

from app.database.supabase_client import SupabaseRestClient


class AdminRepository:
    """Data-access layer using `service_role`; only invoked after `require_admin`."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def count_table(
        self, table: str, *, params: dict[str, str] | None = None
    ) -> int:
        """Count rows in a table using `service_role`."""
        return await self._client.count(
            table, params=params, use_service_role=True
        )

    async def list_usage_statuses_since(
        self, since_iso: str
    ) -> list[dict[str, Any]]:
        """Fetch usage statuses over the lookback window for 30d aggregates."""
        return await self._client.select(
            "usage_logs",
            params={
                "created_at": f"gte.{since_iso}",
                "select": "status",
            },
            use_service_role=True,
        )

    async def list_all_providers(self) -> list[dict[str, Any]]:
        """List all providers including disabled ones."""
        return await self._client.select(
            "ai_providers",
            params={"select": "*", "order": "id.asc"},
            use_service_role=True,
        )

    async def update_provider(
        self, provider_id: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Update an AI provider and stamp `last_verified_at` when status changes."""
        body = dict(payload)
        if "status" in body:
            body["last_verified_at"] = datetime.now(timezone.utc).isoformat()
        if not body:
            rows = await self._client.select(
                "ai_providers",
                params={"id": f"eq.{provider_id}", "select": "*"},
                use_service_role=True,
            )
            return rows[0] if rows else None

        rows = await self._client.update(
            "ai_providers",
            params={"id": f"eq.{provider_id}"},
            json_body=body,
            use_service_role=True,
        )
        return rows[0] if rows else None

    async def list_all_models(self) -> list[dict[str, Any]]:
        """List all models including disabled ones."""
        return await self._client.select(
            "ai_models",
            params={"select": "*", "order": "display_name.asc"},
            use_service_role=True,
        )

    async def update_model(
        self, model_id: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Update an AI model and stamp `last_verified_at` when status changes."""
        body = dict(payload)
        if "status" in body:
            body["last_verified_at"] = datetime.now(timezone.utc).isoformat()
        if not body:
            rows = await self._client.select(
                "ai_models",
                params={"id": f"eq.{model_id}", "select": "*"},
                use_service_role=True,
            )
            return rows[0] if rows else None

        rows = await self._client.update(
            "ai_models",
            params={"id": f"eq.{model_id}"},
            json_body=body,
            use_service_role=True,
        )
        return rows[0] if rows else None

    async def list_users(self, *, limit: int = 100) -> list[dict[str, Any]]:
        """List user profile summaries ordered newest first."""
        return await self._client.select(
            "profiles",
            params={
                "select": "id,email,display_name,role,selected_mode,onboarding_completed,created_at",
                "order": "created_at.desc",
                "limit": str(limit),
            },
            use_service_role=True,
        )

    async def create_audit_log(
        self,
        *,
        actor_id: str | None,
        action: str,
        target_type: str | None = None,
        target_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        """Append an administrative audit entry into `public.audit_logs`."""
        rows = await self._client.insert(
            "audit_logs",
            json_body={
                "actor_id": actor_id,
                "action": action,
                "target_type": target_type,
                "target_id": target_id,
                "metadata": metadata or {},
            },
            use_service_role=True,
        )
        return rows[0] if rows else None

    async def list_audit_logs(self, *, limit: int = 50) -> list[dict[str, Any]]:
        """List recent audit logs ordered newest first."""
        return await self._client.select(
            "audit_logs",
            params={
                "select": "*",
                "order": "created_at.desc",
                "limit": str(limit),
            },
            use_service_role=True,
        )
