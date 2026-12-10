"""Personal usage analytics aggregation service."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from app.auth.jwt import AuthenticatedUser
from app.schemas.analytics import (
    DailyUsagePoint,
    ModelUsageBreakdown,
    UsageLogItem,
    UserAnalyticsSummaryResponse,
)
from app.usage.repository import UsageRepository


def _parse_dt(value: object) -> datetime | None:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str) and value.strip():
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
        except ValueError:
            return None
    return None


class AnalyticsService:
    """Computes personal usage summaries from user-scoped `public.usage_logs`."""

    def __init__(self, usage_repository: UsageRepository | None = None) -> None:
        self._usage_repo = usage_repository or UsageRepository()

    async def get_user_analytics(
        self, user: AuthenticatedUser, *, days: int = 30
    ) -> UserAnalyticsSummaryResponse:
        now = datetime.now(timezone.utc)
        since = now - timedelta(days=days)
        raw_logs = await self._usage_repo.list_usage_logs(
            user_id=user.id,
            access_token=user.access_token,
            since_iso=since.isoformat(),
        )

        filtered_logs: list[tuple[dict[str, Any], datetime]] = []
        for row in raw_logs:
            dt = _parse_dt(row.get("created_at"))
            if dt is not None and dt >= since:
                filtered_logs.append((row, dt))

        filtered_logs.sort(key=lambda item: item[1], reverse=True)

        total_requests = len(filtered_logs)
        success_count = 0
        recovery_count = 0
        error_count = 0
        total_prompt_tokens = 0
        total_completion_tokens = 0
        latencies: list[int] = []

        model_buckets: dict[tuple[str, str], dict[str, Any]] = defaultdict(
            lambda: {
                "requests": 0,
                "success_count": 0,
                "recovered_count": 0,
                "error_count": 0,
                "latencies": [],
                "total_tokens": 0,
            }
        )
        daily_buckets: dict[str, dict[str, int]] = defaultdict(
            lambda: {"requests": 0, "tokens": 0, "errors": 0}
        )

        for row, dt in filtered_logs:
            status = str(row.get("status") or "error")
            p_tok = row.get("prompt_tokens")
            c_tok = row.get("completion_tokens")
            prompt_tok = p_tok if isinstance(p_tok, int) and p_tok > 0 else 0
            comp_tok = c_tok if isinstance(c_tok, int) and c_tok > 0 else 0
            row_tokens = prompt_tok + comp_tok
            total_prompt_tokens += prompt_tok
            total_completion_tokens += comp_tok

            lat = row.get("latency_ms")
            if isinstance(lat, int) and lat >= 0:
                latencies.append(lat)

            if status == "success":
                success_count += 1
            elif status == "recovered":
                recovery_count += 1
            elif status == "error":
                error_count += 1

            model_id = str(row.get("model_id") or "unknown")
            provider_id = str(row.get("provider_id") or "unknown")
            mb = model_buckets[(model_id, provider_id)]
            mb["requests"] += 1
            if status == "success":
                mb["success_count"] += 1
            elif status == "recovered":
                mb["recovered_count"] += 1
            elif status == "error":
                mb["error_count"] += 1
            if isinstance(lat, int) and lat >= 0:
                mb["latencies"].append(lat)
            mb["total_tokens"] += row_tokens

            day_key = dt.astimezone(timezone.utc).strftime("%Y-%m-%d")
            db = daily_buckets[day_key]
            db["requests"] += 1
            db["tokens"] += row_tokens
            if status == "error":
                db["errors"] += 1

        success_rate = (
            round(((success_count + recovery_count) / total_requests) * 100.0, 2)
            if total_requests > 0
            else 0.0
        )
        avg_latency = (
            round(sum(latencies) / len(latencies), 1) if latencies else None
        )

        by_model = [
            ModelUsageBreakdown(
                model_id=model_id,
                provider_id=provider_id,
                requests=bucket["requests"],
                success_count=bucket["success_count"],
                recovered_count=bucket["recovered_count"],
                error_count=bucket["error_count"],
                avg_latency_ms=(
                    round(sum(bucket["latencies"]) / len(bucket["latencies"]), 1)
                    if bucket["latencies"]
                    else None
                ),
                total_tokens=bucket["total_tokens"],
            )
            for (model_id, provider_id), bucket in model_buckets.items()
        ]
        by_model.sort(key=lambda m: (-m.requests, m.model_id))

        daily_series = [
            DailyUsagePoint(
                date=day_key,
                requests=bucket["requests"],
                tokens=bucket["tokens"],
                errors=bucket["errors"],
            )
            for day_key, bucket in sorted(daily_buckets.items())
        ]

        recent_logs = [
            UsageLogItem.model_validate(row) for row, _ in filtered_logs[:25]
        ]

        return UserAnalyticsSummaryResponse(
            days=days,
            total_requests=total_requests,
            success_rate=success_rate,
            recovery_count=recovery_count,
            error_count=error_count,
            avg_latency_ms=avg_latency,
            total_prompt_tokens=total_prompt_tokens,
            total_completion_tokens=total_completion_tokens,
            by_model=by_model,
            daily_series=daily_series,
            recent_logs=recent_logs,
        )
