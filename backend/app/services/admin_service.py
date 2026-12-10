"""Service layer for Admin Control Panel operations and audit trail logging."""

import asyncio
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status

from app.auth.jwt import AuthenticatedUser
from app.repositories.admin_repository import AdminRepository
from app.schemas.admin import (
    AdminModelResponse,
    AdminModelUpdateRequest,
    AdminOverviewResponse,
    AdminProviderResponse,
    AdminProviderUpdateRequest,
    AdminUserSummary,
    AuditLogItem,
)


class AdminService:
    """Orchestrates platform administration and records audit entries on mutations."""

    def __init__(self, repository: AdminRepository | None = None) -> None:
        self._repo = repository or AdminRepository()

    @staticmethod
    def _not_found(code: str, message: str) -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": code, "message": message}},
        )

    async def get_overview(self) -> AdminOverviewResponse:
        since_30d = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        (
            total_users,
            total_conversations,
            total_documents,
            active_providers,
            active_models,
            usage_rows,
        ) = await asyncio.gather(
            self._repo.count_table("profiles"),
            self._repo.count_table("conversations"),
            self._repo.count_table("documents"),
            self._repo.count_table("ai_providers", params={"is_enabled": "eq.true"}),
            self._repo.count_table("ai_models", params={"is_enabled": "eq.true"}),
            self._repo.list_usage_statuses_since(since_30d),
        )

        total_requests_30d = len(usage_rows)
        recovery_events_30d = sum(
            1 for r in usage_rows if r.get("status") == "recovered"
        )
        error_events_30d = sum(
            1 for r in usage_rows if r.get("status") == "error"
        )

        return AdminOverviewResponse(
            total_users=total_users,
            total_conversations=total_conversations,
            total_documents=total_documents,
            total_requests_30d=total_requests_30d,
            recovery_events_30d=recovery_events_30d,
            error_events_30d=error_events_30d,
            active_providers=active_providers,
            active_models=active_models,
        )

    async def list_providers(self) -> list[AdminProviderResponse]:
        rows = await self._repo.list_all_providers()
        return [AdminProviderResponse.model_validate(r) for r in rows]

    async def update_provider(
        self,
        admin_user: AuthenticatedUser,
        provider_id: str,
        request: AdminProviderUpdateRequest,
    ) -> AdminProviderResponse:
        updates = request.model_dump(exclude_unset=True)
        for field in ("is_enabled", "status"):
            if field in updates and updates[field] is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail={
                        "error": {
                            "code": "invalid_provider_update",
                            "message": f"Field '{field}' cannot be null.",
                        }
                    },
                )

        row = await self._repo.update_provider(provider_id, updates)
        if not row:
            raise self._not_found("provider_not_found", "AI provider not found.")

        await self._repo.create_audit_log(
            actor_id=admin_user.id,
            action="provider.update",
            target_type="ai_provider",
            target_id=provider_id,
            metadata={"changes": updates},
        )
        return AdminProviderResponse.model_validate(row)

    async def list_models(self) -> list[AdminModelResponse]:
        rows = await self._repo.list_all_models()
        return [AdminModelResponse.model_validate(r) for r in rows]

    async def update_model(
        self,
        admin_user: AuthenticatedUser,
        model_id: str,
        request: AdminModelUpdateRequest,
    ) -> AdminModelResponse:
        updates = request.model_dump(exclude_unset=True)
        for field in ("is_enabled", "status", "is_free_tier_eligible"):
            if field in updates and updates[field] is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail={
                        "error": {
                            "code": "invalid_model_update",
                            "message": f"Field '{field}' cannot be null.",
                        }
                    },
                )

        row = await self._repo.update_model(model_id, updates)
        if not row:
            raise self._not_found("model_not_found", "AI model not found.")

        await self._repo.create_audit_log(
            actor_id=admin_user.id,
            action="model.update",
            target_type="ai_model",
            target_id=model_id,
            metadata={"changes": updates},
        )
        return AdminModelResponse.model_validate(row)

    async def list_users(self, *, limit: int = 100) -> list[AdminUserSummary]:
        rows = await self._repo.list_users(limit=limit)
        return [AdminUserSummary.model_validate(r) for r in rows]

    async def list_audit_logs(self, *, limit: int = 50) -> list[AuditLogItem]:
        rows = await self._repo.list_audit_logs(limit=limit)
        return [AuditLogItem.model_validate(r) for r in rows]
