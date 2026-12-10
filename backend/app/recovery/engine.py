"""Smart Model Recovery Engine for cloud SSE inference."""

from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass
from typing import Any

from fastapi import HTTPException, status
import httpx

from app.auth.jwt import AuthenticatedUser
from app.providers.base import (
    BaseCloudProvider,
    ChatMessage,
    ProviderError,
    ProviderStreamRequest,
    StreamDelta,
)
from app.providers.registry import get_provider, is_supported_cloud_provider
from app.services.api_key_service import ApiKeyService


@dataclass(frozen=True, slots=True)
class RecoveryNoticeEvent:
    """Transparent notification emitted when cloud recovery switches models."""

    from_model_id: str
    to_model_id: str
    to_provider_id: str
    reason: str
    category: str


@dataclass(frozen=True, slots=True)
class RecoveryDeltaEvent:
    """Delta yielded from the active cloud model."""

    model_id: str
    provider_id: str
    delta: StreamDelta


@dataclass(frozen=True, slots=True)
class ResolvedModelTarget:
    """Cloud model candidate paired with its resolved API key."""

    model: dict[str, Any]
    api_key: str


@dataclass(frozen=True, slots=True)
class RecoveryPlan:
    """Validated primary model target and ordered fallback cloud candidates."""

    primary_model: dict[str, Any]
    primary_key: str | None
    fallbacks: list[ResolvedModelTarget]


class SmartRecoveryEngine:
    """Coordinates cloud provider resolution and pre-first-token fallback."""

    MAX_FALLBACK_ATTEMPTS = 2

    def __init__(
        self,
        *,
        api_key_service: ApiKeyService | None = None,
        provider_factory: Callable[[str], BaseCloudProvider] | None = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._api_key_service = api_key_service or ApiKeyService()
        self._http_client = http_client
        self._provider_factory = provider_factory or (
            lambda pid: get_provider(pid, client=self._http_client)
        )

    async def prepare_plan(
        self,
        *,
        user: AuthenticatedUser,
        primary_model: dict[str, Any],
        all_models: list[dict[str, Any]],
        allow_recovery: bool,
    ) -> RecoveryPlan:
        """Validate local-privacy rules and resolve keys for primary & fallback models."""
        if (
            primary_model.get("access_mode") == "local"
            or primary_model.get("provider_id") == "ollama"
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error": {
                        "code": "local_inference_direct_only",
                        "message": (
                            "Local Ollama models run directly in your browser and "
                            "never fall back to cloud models."
                        ),
                    }
                },
            )

        primary_provider_id = str(primary_model["provider_id"])
        if not is_supported_cloud_provider(primary_provider_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error": {
                        "code": "unsupported_provider",
                        "message": f"Provider '{primary_provider_id}' is not supported.",
                    }
                },
            )

        key_cache: dict[str, str | None] = {}

        async def _get_key(provider_id: str) -> str | None:
            if provider_id not in key_cache:
                key_cache[provider_id] = (
                    await self._api_key_service.resolve_provider_api_key(
                        user.id, user.access_token, provider_id
                    )
                )
            return key_cache[provider_id]

        primary_key = await _get_key(primary_provider_id)

        fallbacks: list[ResolvedModelTarget] = []
        if allow_recovery:
            candidates = [
                m
                for m in all_models
                if m.get("access_mode") == "cloud"
                and m.get("id") != primary_model.get("id")
                and m.get("is_enabled", True)
                and is_supported_cloud_provider(str(m.get("provider_id", "")))
            ]
            # Prioritize operational status, then different provider, then free-tier
            candidates.sort(
                key=lambda m: (
                    0 if m.get("status") == "operational" else 1,
                    0 if m.get("provider_id") != primary_provider_id else 1,
                    0 if m.get("is_free_tier_eligible", True) else 1,
                    str(m.get("id", "")),
                )
            )
            for candidate in candidates:
                if len(fallbacks) >= self.MAX_FALLBACK_ATTEMPTS:
                    break
                cand_key = await _get_key(str(candidate["provider_id"]))
                if cand_key:
                    fallbacks.append(
                        ResolvedModelTarget(model=candidate, api_key=cand_key)
                    )

        if not primary_key and not fallbacks:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error": {
                        "code": "missing_api_key",
                        "message": (
                            f"No API key is configured for '{primary_provider_id}'."
                        ),
                    }
                },
            )

        return RecoveryPlan(
            primary_model=primary_model,
            primary_key=primary_key,
            fallbacks=fallbacks,
        )

    async def stream_with_recovery(
        self,
        *,
        plan: RecoveryPlan,
        messages: list[ChatMessage],
        temperature: float,
        max_tokens: int | None,
    ) -> AsyncIterator[RecoveryNoticeEvent | RecoveryDeltaEvent]:
        """Stream from primary model, falling back only before first text chunk."""
        primary = plan.primary_model
        primary_id = str(primary["id"])
        primary_provider_id = str(primary["provider_id"])

        last_error: ProviderError | None = None
        failure_reason = ""
        failure_category = ""

        if plan.primary_key:
            first_text_yielded = False
            primary_req = ProviderStreamRequest(
                model_id=primary_id,
                provider_model_id=str(primary["provider_model_id"]),
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            adapter = self._provider_factory(primary_provider_id)
            try:
                async for delta in adapter.stream_chat(primary_req, plan.primary_key):
                    if delta.content:
                        first_text_yielded = True
                    yield RecoveryDeltaEvent(
                        model_id=primary_id,
                        provider_id=primary_provider_id,
                        delta=delta,
                    )
                return
            except ProviderError as exc:
                if first_text_yielded or not exc.retryable or not plan.fallbacks:
                    raise
                last_error = exc
                failure_reason = exc.message
                failure_category = exc.category
        else:
            failure_reason = f"No API key configured for '{primary_provider_id}'."
            failure_category = "missing_api_key"

        # Pre-first-token recovery across up to MAX_FALLBACK_ATTEMPTS candidates
        for target in plan.fallbacks:
            fb_model = target.model
            fb_id = str(fb_model["id"])
            fb_provider_id = str(fb_model["provider_id"])
            fb_req = ProviderStreamRequest(
                model_id=fb_id,
                provider_model_id=str(fb_model["provider_model_id"]),
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            fb_adapter = self._provider_factory(fb_provider_id)
            fb_first_text_yielded = False
            recovery_emitted = False

            try:
                async for delta in fb_adapter.stream_chat(fb_req, target.api_key):
                    if not recovery_emitted:
                        yield RecoveryNoticeEvent(
                            from_model_id=primary_id,
                            to_model_id=fb_id,
                            to_provider_id=fb_provider_id,
                            reason=failure_reason,
                            category=failure_category,
                        )
                        recovery_emitted = True
                    if delta.content:
                        fb_first_text_yielded = True
                    yield RecoveryDeltaEvent(
                        model_id=fb_id,
                        provider_id=fb_provider_id,
                        delta=delta,
                    )
                return
            except ProviderError as exc:
                if fb_first_text_yielded or recovery_emitted or not exc.retryable:
                    raise
                last_error = exc
                failure_reason = exc.message
                failure_category = exc.category

        if last_error is not None:
            raise last_error
