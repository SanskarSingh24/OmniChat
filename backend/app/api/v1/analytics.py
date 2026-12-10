"""Personal Usage Analytics API routes."""

from fastapi import APIRouter, Depends, Query

from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.analytics import UserAnalyticsSummaryResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics")


def get_analytics_service() -> AnalyticsService:
    """Provide an AnalyticsService instance (overridable in tests)."""
    return AnalyticsService()


@router.get("/me", response_model=UserAnalyticsSummaryResponse)
async def get_my_analytics(
    days: int = Query(default=30, ge=1, le=90),
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
) -> UserAnalyticsSummaryResponse:
    """Return personal usage summary, model breakdown, daily series, and recent logs."""
    return await service.get_user_analytics(current_user, days=days)
