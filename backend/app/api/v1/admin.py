"""Backend-verified Admin Control Panel and Audit Log API routes."""

from fastapi import APIRouter, Depends, Query

from app.auth.dependencies import require_admin
from app.auth.jwt import AuthenticatedUser
from app.schemas.admin import (
    AdminModelResponse,
    AdminModelUpdateRequest,
    AdminOverviewResponse,
    AdminProviderResponse,
    AdminProviderUpdateRequest,
    AdminUserSummary,
    AuditLogItem,
)
from app.services.admin_service import AdminService

router = APIRouter(
    prefix="/admin",
    dependencies=[Depends(require_admin)],
)


def get_admin_service() -> AdminService:
    """Provide an AdminService instance (overridable in tests)."""
    return AdminService()


@router.get("/overview", response_model=AdminOverviewResponse)
async def get_admin_overview(
    service: AdminService = Depends(get_admin_service),
) -> AdminOverviewResponse:
    """Return platform-wide counts and 30-day health aggregates."""
    return await service.get_overview()


@router.get("/providers", response_model=list[AdminProviderResponse])
async def list_admin_providers(
    service: AdminService = Depends(get_admin_service),
) -> list[AdminProviderResponse]:
    """List all AI providers (including disabled ones)."""
    return await service.list_providers()


@router.patch("/providers/{provider_id}", response_model=AdminProviderResponse)
async def update_admin_provider(
    provider_id: str,
    payload: AdminProviderUpdateRequest,
    admin_user: AuthenticatedUser = Depends(require_admin),
    service: AdminService = Depends(get_admin_service),
) -> AdminProviderResponse:
    """Update provider availability/health and record an audit log entry."""
    return await service.update_provider(admin_user, provider_id, payload)


@router.get("/models", response_model=list[AdminModelResponse])
async def list_admin_models(
    service: AdminService = Depends(get_admin_service),
) -> list[AdminModelResponse]:
    """List all AI models (including disabled ones)."""
    return await service.list_models()


@router.patch("/models/{model_id:path}", response_model=AdminModelResponse)
async def update_admin_model(
    model_id: str,
    payload: AdminModelUpdateRequest,
    admin_user: AuthenticatedUser = Depends(require_admin),
    service: AdminService = Depends(get_admin_service),
) -> AdminModelResponse:
    """Update model availability/health/free-tier eligibility and record an audit entry."""
    return await service.update_model(admin_user, model_id, payload)


@router.get("/users", response_model=list[AdminUserSummary])
async def list_admin_users(
    limit: int = Query(default=100, ge=1, le=500),
    service: AdminService = Depends(get_admin_service),
) -> list[AdminUserSummary]:
    """List user profiles for platform administration."""
    return await service.list_users(limit=limit)


@router.get("/audit-logs", response_model=list[AuditLogItem])
async def list_admin_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    service: AdminService = Depends(get_admin_service),
) -> list[AuditLogItem]:
    """List recent administrative audit trail entries."""
    return await service.list_audit_logs(limit=limit)
