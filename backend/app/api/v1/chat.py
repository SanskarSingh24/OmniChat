"""Cloud SSE chat streaming endpoint."""

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.ai_engine.service import AiEngineService
from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.schemas.chat import ChatStreamRequest
from app.security.rate_limiter import rate_limit

router = APIRouter(prefix="/chat")


def get_ai_engine_service() -> AiEngineService:
    """Provide an AiEngineService instance (overridable in tests)."""
    return AiEngineService()


@router.post(
    "/stream",
    dependencies=[Depends(rate_limit("chat_stream", limit=30, window_seconds=60))],
)
async def stream_chat(
    payload: ChatStreamRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: AiEngineService = Depends(get_ai_engine_service),
) -> StreamingResponse:
    """Stream cloud AI responses via Server-Sent Events (SSE)."""
    event_stream = await service.prepare_stream(current_user, payload)
    return StreamingResponse(
        event_stream,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
