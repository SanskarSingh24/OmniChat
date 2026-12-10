"""AI engine service orchestrating validation, recovery, SSE streaming, and usage logging."""

from collections.abc import AsyncIterator
import json
import logging
import time
from typing import Any

from fastapi import HTTPException, status

from app.auth.jwt import AuthenticatedUser
from app.providers.base import ProviderError
from app.rag.prompt_builder import build_rag_context, inject_rag_context
from app.recovery.engine import (
    RecoveryDeltaEvent,
    RecoveryNoticeEvent,
    RecoveryPlan,
    SmartRecoveryEngine,
)
from app.repositories.model_repository import ModelRepository
from app.schemas.chat import ChatStreamRequest
from app.schemas.documents import DocumentSearchRequest
from app.services.document_service import DocumentService
from app.usage.repository import UsageRepository

logger = logging.getLogger("omnichat.ai_engine.service")


def _format_sse(event: str, data: dict[str, Any]) -> str:
    """Format a named Server-Sent Event frame."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


class AiEngineService:
    """Coordinates cloud inference streaming, model recovery, and telemetry."""

    def __init__(
        self,
        *,
        model_repository: ModelRepository | None = None,
        recovery_engine: SmartRecoveryEngine | None = None,
        usage_repository: UsageRepository | None = None,
        document_service: DocumentService | None = None,
    ) -> None:
        self._model_repo = model_repository or ModelRepository()
        self._recovery = recovery_engine or SmartRecoveryEngine()
        self._usage_repo = usage_repository or UsageRepository()
        self._document_service = document_service or DocumentService()

    async def prepare_stream(
        self,
        user: AuthenticatedUser,
        request: ChatStreamRequest,
    ) -> AsyncIterator[str]:
        """Validate model & key availability up front, then return an SSE generator."""
        models = await self._model_repo.list_models(user.access_token)
        primary_model = next(
            (m for m in models if m.get("id") == request.model_id), None
        )
        if primary_model is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "error": {
                        "code": "model_not_found",
                        "message": f"Model '{request.model_id}' was not found or is disabled.",
                    }
                },
            )

        plan = await self._recovery.prepare_plan(
            user=user,
            primary_model=primary_model,
            all_models=models,
            allow_recovery=request.allow_recovery,
        )
        return self._stream_events(user=user, request=request, plan=plan)

    async def _stream_events(
        self,
        *,
        user: AuthenticatedUser,
        request: ChatStreamRequest,
        plan: RecoveryPlan,
    ) -> AsyncIterator[str]:
        started_at = time.perf_counter()
        primary_id = str(plan.primary_model["id"])
        primary_provider_id = str(plan.primary_model["provider_id"])

        active_model_id = primary_id
        active_provider_id = primary_provider_id
        recovered = False
        recovered_to_model_id: str | None = None
        prompt_tokens: int | None = None
        completion_tokens: int | None = None
        finish_reason: str | None = None

        yield _format_sse(
            "meta",
            {
                "model_id": primary_id,
                "provider_id": primary_provider_id,
            },
        )

        messages_to_send = request.messages
        if request.document_ids:
            latest_user_query = next(
                (
                    m.content.strip()
                    for m in reversed(request.messages)
                    if m.role == "user" and m.content.strip()
                ),
                "",
            )
            chunks = (
                await self._document_service.search_chunks(
                    user,
                    DocumentSearchRequest(
                        query=latest_user_query,
                        document_ids=request.document_ids,
                        top_k=request.rag_top_k,
                    ),
                )
                if latest_user_query
                else []
            )
            rag_system_prompt, citations = build_rag_context(chunks)
            messages_to_send = inject_rag_context(
                request.messages, rag_system_prompt
            )
            yield _format_sse(
                "citations",
                {"citations": [c.model_dump() for c in citations]},
            )

        try:
            async for item in self._recovery.stream_with_recovery(
                plan=plan,
                messages=messages_to_send,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            ):
                if isinstance(item, RecoveryNoticeEvent):
                    recovered = True
                    recovered_to_model_id = item.to_model_id
                    active_model_id = item.to_model_id
                    active_provider_id = item.to_provider_id
                    yield _format_sse(
                        "recovery",
                        {
                            "from_model_id": item.from_model_id,
                            "to_model_id": item.to_model_id,
                            "to_provider_id": item.to_provider_id,
                            "reason": item.reason,
                            "category": item.category,
                        },
                    )
                elif isinstance(item, RecoveryDeltaEvent):
                    active_model_id = item.model_id
                    active_provider_id = item.provider_id
                    delta = item.delta
                    if delta.prompt_tokens is not None:
                        prompt_tokens = delta.prompt_tokens
                    if delta.completion_tokens is not None:
                        completion_tokens = delta.completion_tokens
                    if delta.finish_reason is not None:
                        finish_reason = delta.finish_reason
                    if delta.content:
                        yield _format_sse("delta", {"content": delta.content})

            latency_ms = int((time.perf_counter() - started_at) * 1000)
            yield _format_sse(
                "done",
                {
                    "model_id": active_model_id,
                    "provider_id": active_provider_id,
                    "recovered": recovered,
                    "latency_ms": latency_ms,
                    "prompt_tokens": prompt_tokens,
                    "completion_tokens": completion_tokens,
                    "finish_reason": finish_reason,
                },
            )
            await self._usage_repo.log_usage(
                user_id=user.id,
                access_token=user.access_token,
                provider_id=primary_provider_id,
                model_id=primary_id,
                access_mode="cloud",
                status="recovered" if recovered else "success",
                recovered_to_model_id=recovered_to_model_id,
                latency_ms=latency_ms,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
            )
        except ProviderError as exc:
            latency_ms = int((time.perf_counter() - started_at) * 1000)
            logger.warning(
                "Chat stream failed on provider=%s model=%s category=%s",
                exc.provider_id,
                active_model_id,
                exc.category,
            )
            yield _format_sse(
                "error",
                {
                    "code": exc.category,
                    "message": exc.message,
                    "provider_id": exc.provider_id,
                    "retryable": exc.retryable,
                },
            )
            await self._usage_repo.log_usage(
                user_id=user.id,
                access_token=user.access_token,
                provider_id=exc.provider_id,
                model_id=active_model_id,
                access_mode="cloud",
                status="error",
                error_category=exc.category,
                recovered_to_model_id=recovered_to_model_id,
                latency_ms=latency_ms,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
            )
        except Exception as exc:
            latency_ms = int((time.perf_counter() - started_at) * 1000)
            logger.error(
                "Unexpected stream failure for model=%s (%s)",
                active_model_id,
                type(exc).__name__,
            )
            yield _format_sse(
                "error",
                {
                    "code": "internal_stream_error",
                    "message": "An unexpected error occurred while streaming.",
                    "provider_id": active_provider_id,
                    "retryable": False,
                },
            )
            await self._usage_repo.log_usage(
                user_id=user.id,
                access_token=user.access_token,
                provider_id=active_provider_id,
                model_id=active_model_id,
                access_mode="cloud",
                status="error",
                error_category="internal_stream_error",
                recovered_to_model_id=recovered_to_model_id,
                latency_ms=latency_ms,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
            )
