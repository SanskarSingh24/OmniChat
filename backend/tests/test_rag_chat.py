"""Tests for grounded RAG prompt building, /documents/context, and citation SSE streaming."""

import json
from typing import Any

from fastapi.testclient import TestClient
import httpx
import pytest

from app.ai_engine.service import AiEngineService
from app.api.v1.chat import get_ai_engine_service
from app.api.v1.documents import get_document_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings
from app.main import app
from app.providers.base import ChatMessage
from app.rag.prompt_builder import build_rag_context, inject_rag_context
from app.recovery.engine import SmartRecoveryEngine
from app.schemas.documents import DocumentSearchRequest, RetrievedChunk
from app.services.api_key_service import ApiKeyService


class FakeModelRepoForRagChat:
    async def list_models(self, access_token: str) -> list[dict[str, Any]]:
        _ = access_token
        return [
            {
                "id": "gemini/gemini-3.8-flash",
                "provider_id": "gemini",
                "provider_model_id": "gemini-3.8-flash",
                "display_name": "Gemini 3.8 Flash",
                "access_mode": "cloud",
                "is_free_tier_eligible": True,
                "is_enabled": True,
                "status": "operational",
            }
        ]


class FakeKeyRepoEmpty:
    async def get_encrypted_key(
        self, user_id: str, access_token: str, provider_id: str
    ) -> None:
        _ = (user_id, access_token, provider_id)
        return None


class FakeUsageRepo:
    async def log_usage(self, **kwargs: Any) -> None:
        _ = kwargs


class FakeDocumentServiceForRag:
    def __init__(self, chunks: list[RetrievedChunk]) -> None:
        self._chunks = chunks
        self.calls: list[DocumentSearchRequest] = []

    async def search_chunks(
        self, user: AuthenticatedUser, request: DocumentSearchRequest
    ) -> list[RetrievedChunk]:
        _ = user
        self.calls.append(request)
        return list(self._chunks)


def _parse_sse(raw_text: str) -> list[tuple[str, dict[str, Any]]]:
    events: list[tuple[str, dict[str, Any]]] = []
    for block in raw_text.strip().split("\n\n"):
        if not block.strip():
            continue
        event_name = ""
        data_json: dict[str, Any] = {}
        for line in block.splitlines():
            if line.startswith("event:"):
                event_name = line[6:].strip()
            elif line.startswith("data:"):
                data_json = json.loads(line[5:].strip())
        if event_name:
            events.append((event_name, data_json))
    return events


def test_build_rag_context_and_truncation() -> None:
    assert build_rag_context([]) == ("", [])

    long_content = "OmniChat RAG uses pgvector cosine similarity. " * 10
    chunks = [
        RetrievedChunk(
            chunk_id="c1",
            document_id="d1",
            filename="architecture.pdf",
            chunk_index=0,
            content=long_content,
            metadata={"page": 3},
            similarity=0.87654321,
        ),
        RetrievedChunk(
            chunk_id="c2",
            document_id="d2",
            filename="notes.txt",
            chunk_index=4,
            content="Local Ollama never falls back to cloud.",
            metadata={},
            similarity=0.75,
        ),
    ]

    prompt, citations = build_rag_context(chunks)
    assert len(citations) == 2
    assert citations[0].index == 1
    assert citations[0].page == 3
    assert citations[0].similarity == 0.8765
    assert len(citations[0].excerpt) <= 220
    assert citations[0].excerpt.endswith("...")
    assert "[1] architecture.pdf (Page 3)" in prompt

    assert citations[1].index == 2
    assert citations[1].page is None
    assert "[2] notes.txt (Chunk 5)" in prompt
    assert "Cite supporting sources inline using bracketed numbers" in prompt


def test_inject_rag_context_prepends_or_merges_without_mutation() -> None:
    user_msg = ChatMessage(role="user", content="Summarize the architecture.")
    original = [user_msg]

    assert inject_rag_context(original, "") == original

    prepended = inject_rag_context(original, "RAG CONTEXT")
    assert len(original) == 1
    assert prepended[0].role == "system"
    assert prepended[0].content == "RAG CONTEXT"
    assert prepended[1] == user_msg

    assistant_sys = ChatMessage(role="system", content="You are a concise architect.")
    with_assistant = [assistant_sys, user_msg]
    merged = inject_rag_context(with_assistant, "RAG CONTEXT")
    assert len(with_assistant) == 2
    assert with_assistant[0].content == "You are a concise architect."
    assert len(merged) == 2
    assert merged[0].role == "system"
    assert merged[0].content == "You are a concise architect.\n\nRAG CONTEXT"


def test_documents_context_endpoint_returns_prompt_and_citations(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    fake_doc_service = FakeDocumentServiceForRag(
        [
            RetrievedChunk(
                chunk_id="c1",
                document_id="doc-1",
                filename="guide.pdf",
                chunk_index=0,
                content="Direct browser uploads use signed URLs.",
                metadata={"page": 2},
                similarity=0.92,
            )
        ]
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_document_service] = lambda: fake_doc_service
    try:
        client = TestClient(app)
        resp = client.post(
            "/api/v1/documents/context",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "query": "How do uploads work?",
                "document_ids": ["doc-1"],
                "top_k": 4,
            },
        )
        assert resp.status_code == 200
        body = resp.json()
        assert "[1] guide.pdf (Page 2)" in body["system_prompt"]
        assert len(body["citations"]) == 1
        assert body["citations"][0]["index"] == 1
        assert body["citations"][0]["page"] == 2
        assert fake_doc_service.calls[0].top_k == 4
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_with_document_ids_emits_citations_and_grounds_provider(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    captured_requests: list[dict[str, Any]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_requests.append(json.loads(request.content.decode("utf-8")))
        sse = (
            'data: {"candidates":[{"content":{"parts":[{"text":"Grounded answer [1]."}]},"finishReason":"STOP"}]}\n'
        )
        return httpx.Response(200, text=sse)

    fake_doc_service = FakeDocumentServiceForRag(
        [
            RetrievedChunk(
                chunk_id="c1",
                document_id="doc-1",
                filename="rag_spec.pdf",
                chunk_index=0,
                content="OmniChat uses 768-dim pgvector embeddings.",
                metadata={"page": 1},
                similarity=0.95,
            )
        ]
    )

    http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    recovery = SmartRecoveryEngine(
        api_key_service=ApiKeyService(
            repository=FakeKeyRepoEmpty(),  # type: ignore[arg-type]
            settings=Settings(GEMINI_API_KEY="platform-gemini-key"),
        ),
        http_client=http_client,
    )
    ai_service = AiEngineService(
        model_repository=FakeModelRepoForRagChat(),  # type: ignore[arg-type]
        recovery_engine=recovery,
        usage_repository=FakeUsageRepo(),  # type: ignore[arg-type]
        document_service=fake_doc_service,  # type: ignore[arg-type]
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_ai_engine_service] = lambda: ai_service

    try:
        client = TestClient(app)
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "gemini/gemini-3.8-flash",
                "messages": [
                    {"role": "system", "content": "Custom assistant rule."},
                    {"role": "user", "content": "What embedding dim does OmniChat use?"},
                ],
                "document_ids": ["doc-1"],
                "rag_top_k": 3,
            },
        )
        assert resp.status_code == 200
        events = _parse_sse(resp.text)
        assert [name for name, _ in events] == [
            "meta",
            "citations",
            "delta",
            "done",
        ]
        citations = events[1][1]["citations"]
        assert len(citations) == 1
        assert citations[0]["index"] == 1
        assert citations[0]["filename"] == "rag_spec.pdf"
        assert citations[0]["page"] == 1

        sys_text = captured_requests[0]["systemInstruction"]["parts"][0]["text"]
        assert "Custom assistant rule." in sys_text
        assert "OmniChat uses 768-dim pgvector embeddings." in sys_text
        assert fake_doc_service.calls[0].top_k == 3
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_with_empty_retrieval_still_emits_empty_citations(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        sse = (
            'data: {"candidates":[{"content":{"parts":[{"text":"No matching docs."}]},"finishReason":"STOP"}]}\n'
        )
        return httpx.Response(200, text=sse)

    fake_doc_service = FakeDocumentServiceForRag([])
    http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    recovery = SmartRecoveryEngine(
        api_key_service=ApiKeyService(
            repository=FakeKeyRepoEmpty(),  # type: ignore[arg-type]
            settings=Settings(GEMINI_API_KEY="platform-gemini-key"),
        ),
        http_client=http_client,
    )
    ai_service = AiEngineService(
        model_repository=FakeModelRepoForRagChat(),  # type: ignore[arg-type]
        recovery_engine=recovery,
        usage_repository=FakeUsageRepo(),  # type: ignore[arg-type]
        document_service=fake_doc_service,  # type: ignore[arg-type]
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_ai_engine_service] = lambda: ai_service

    try:
        client = TestClient(app)
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "gemini/gemini-3.8-flash",
                "messages": [{"role": "user", "content": "Anything here?"}],
                "document_ids": ["doc-1"],
            },
        )
        assert resp.status_code == 200
        events = _parse_sse(resp.text)
        assert [name for name, _ in events] == [
            "meta",
            "citations",
            "delta",
            "done",
        ]
        assert events[1][1] == {"citations": []}
    finally:
        app.dependency_overrides.clear()


def test_chat_stream_without_document_ids_skips_rag_and_citations(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        sse = (
            'data: {"candidates":[{"content":{"parts":[{"text":"Regular answer."}]},"finishReason":"STOP"}]}\n'
        )
        return httpx.Response(200, text=sse)

    fake_doc_service = FakeDocumentServiceForRag([])
    http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    recovery = SmartRecoveryEngine(
        api_key_service=ApiKeyService(
            repository=FakeKeyRepoEmpty(),  # type: ignore[arg-type]
            settings=Settings(GEMINI_API_KEY="platform-gemini-key"),
        ),
        http_client=http_client,
    )
    ai_service = AiEngineService(
        model_repository=FakeModelRepoForRagChat(),  # type: ignore[arg-type]
        recovery_engine=recovery,
        usage_repository=FakeUsageRepo(),  # type: ignore[arg-type]
        document_service=fake_doc_service,  # type: ignore[arg-type]
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_ai_engine_service] = lambda: ai_service

    try:
        client = TestClient(app)
        resp = client.post(
            "/api/v1/chat/stream",
            headers={"Authorization": "Bearer user-jwt"},
            json={
                "model_id": "gemini/gemini-3.8-flash",
                "messages": [{"role": "user", "content": "Hello"}],
            },
        )
        assert resp.status_code == 200
        events = _parse_sse(resp.text)
        assert [name for name, _ in events] == ["meta", "delta", "done"]
        assert fake_doc_service.calls == []
    finally:
        app.dependency_overrides.clear()
