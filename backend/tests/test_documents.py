"""Tests for RAG parsing, chunking, 768-dim embeddings, and /api/v1/documents."""

from copy import deepcopy
from datetime import datetime, timezone
import math
from typing import Any
import uuid

from fastapi.testclient import TestClient
import httpx
import pytest

from app.api.v1.documents import get_document_service
from app.auth import dependencies as auth_dependencies
from app.auth.jwt import AuthenticatedUser
from app.core.config import Settings
from app.main import app
from app.rag.chunker import chunk_sections
from app.rag.embeddings import (
    EMBEDDING_DIM,
    EmbeddingService,
    format_pgvector,
    hash_embed_text,
)
from app.rag.parser import DocumentParseError, extract_text
from app.services.api_key_service import ApiKeyService
from app.services.document_service import DocumentService


class FakeDocumentRepository:
    """In-memory RLS-scoped stub for `documents`, `document_chunks`, and Storage."""

    def __init__(self, storage_blobs: dict[str, bytes] | None = None) -> None:
        self._docs: dict[str, dict[str, Any]] = {}
        self._chunks: list[dict[str, Any]] = []
        self._storage: dict[str, bytes] = dict(storage_blobs or {})
        self.deleted_storage_paths: list[str] = []
        self.rpc_calls: list[dict[str, Any]] = []

    async def list_documents(
        self,
        user_id: str,
        access_token: str,
        *,
        project_id: str | None = None,
    ) -> list[dict[str, Any]]:
        _ = access_token
        return [
            deepcopy(d)
            for d in self._docs.values()
            if d["user_id"] == user_id
            and (project_id is None or d["project_id"] == project_id)
        ]

    async def get_document(
        self, document_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._docs.get(document_id)
        return deepcopy(row) if row else None

    async def create_document(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        _ = access_token
        now = datetime.now(timezone.utc).isoformat()
        did = str(uuid.uuid4())
        row = {
            "id": did,
            "user_id": user_id,
            "project_id": payload.get("project_id"),
            "filename": payload["filename"],
            "mime_type": payload["mime_type"],
            "file_size": payload["file_size"],
            "storage_path": payload["storage_path"],
            "status": "pending",
            "error_message": None,
            "created_at": now,
            "updated_at": now,
        }
        self._docs[did] = row
        return deepcopy(row)

    async def update_document_status(
        self,
        document_id: str,
        access_token: str,
        status: str,
        *,
        error_message: str | None = None,
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._docs.get(document_id)
        if not row:
            return None
        row["status"] = status
        row["error_message"] = error_message
        row["updated_at"] = datetime.now(timezone.utc).isoformat()
        return deepcopy(row)

    async def delete_document(
        self, document_id: str, access_token: str
    ) -> dict[str, Any] | None:
        _ = access_token
        row = self._docs.pop(document_id, None)
        if row:
            self._chunks = [
                c for c in self._chunks if c["document_id"] != document_id
            ]
        return deepcopy(row) if row else None

    async def delete_document_chunks(
        self, document_id: str, access_token: str
    ) -> None:
        _ = access_token
        self._chunks = [
            c for c in self._chunks if c["document_id"] != document_id
        ]

    async def insert_document_chunks(
        self, chunks: list[dict[str, Any]], access_token: str
    ) -> None:
        _ = access_token
        self._chunks.extend(deepcopy(chunks))

    async def download_storage_object(
        self, bucket: str, storage_path: str, access_token: str
    ) -> bytes:
        _ = (bucket, access_token)
        return self._storage[storage_path]

    async def delete_storage_object(
        self, bucket: str, storage_path: str, access_token: str
    ) -> None:
        _ = (bucket, access_token)
        self.deleted_storage_paths.append(storage_path)
        self._storage.pop(storage_path, None)

    async def match_chunks(
        self,
        *,
        query_embedding: str,
        match_count: int,
        filter_document_ids: list[str] | None,
        access_token: str,
    ) -> list[dict[str, Any]]:
        _ = access_token
        self.rpc_calls.append(
            {
                "query_embedding": query_embedding,
                "match_count": match_count,
                "filter_document_ids": filter_document_ids,
            }
        )
        results: list[dict[str, Any]] = []
        for chunk in self._chunks:
            doc = self._docs.get(chunk["document_id"])
            if not doc or doc["status"] != "ready":
                continue
            if (
                filter_document_ids
                and chunk["document_id"] not in filter_document_ids
            ):
                continue
            results.append(
                {
                    "chunk_id": str(uuid.uuid4()),
                    "document_id": chunk["document_id"],
                    "filename": doc["filename"],
                    "chunk_index": chunk["chunk_index"],
                    "content": chunk["content"],
                    "metadata": chunk["metadata"],
                    "similarity": 0.91,
                }
            )
        return results[:match_count]


class FakeKeyRepoEmpty:
    async def get_encrypted_key(
        self, user_id: str, access_token: str, provider_id: str
    ) -> None:
        _ = (user_id, access_token, provider_id)
        return None


def test_txt_and_csv_parsing_and_chunking() -> None:
    txt_bytes = ("Paragraph one about OmniChat.\n\n" + "Sentence two. " * 120).encode(
        "utf-8"
    )
    txt_sections = extract_text(txt_bytes, "text/plain", "notes.txt")
    assert len(txt_sections) == 1
    assert txt_sections[0]["metadata"] == {"page": None, "source": "notes.txt"}

    chunks = chunk_sections(txt_sections, chunk_size=300, chunk_overlap=50)
    assert len(chunks) > 2
    assert [c["chunk_index"] for c in chunks] == list(range(len(chunks)))
    assert all(len(c["content"]) <= 300 for c in chunks)
    assert all(c["metadata"]["source"] == "notes.txt" for c in chunks)

    csv_bytes = b"model,provider,mode\nQwen 2.5,ollama,local\nGemini 3.8,gemini,cloud\n"
    csv_sections = extract_text(csv_bytes, "text/csv", "models.csv")
    assert "Columns: model | provider | mode" in csv_sections[0]["text"]
    assert "provider: ollama" in csv_sections[0]["text"]

    with pytest.raises(DocumentParseError):
        extract_text(b"   ", "text/plain", "empty.txt")

    with pytest.raises(DocumentParseError):
        extract_text(b"hi", "application/octet-stream", "bin.exe")


def test_hash_embed_text_is_768_dim_l2_normalized() -> None:
    vec = hash_embed_text("PostgreSQL pgvector similarity search")
    assert len(vec) == EMBEDDING_DIM
    norm = math.sqrt(sum(v * v for v in vec))
    assert norm == pytest.approx(1.0, rel=1e-5)
    assert vec == hash_embed_text("PostgreSQL pgvector similarity search")

    formatted = format_pgvector(vec)
    assert formatted.startswith("[") and formatted.endswith("]")
    assert len(formatted.split(",")) == EMBEDDING_DIM


@pytest.mark.asyncio
async def test_embedding_service_uses_gemini_and_falls_back_to_local_hash() -> None:
    def ok_handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["x-goog-api-key"] == "gemini-embed-key"
        return httpx.Response(
            200,
            json={"embeddings": [{"values": [0.1] * EMBEDDING_DIM}]},
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(ok_handler)) as client:
        svc = EmbeddingService(
            api_key_service=ApiKeyService(
                repository=FakeKeyRepoEmpty(),  # type: ignore[arg-type]
                settings=Settings(GEMINI_API_KEY="gemini-embed-key"),
            ),
            http_client=client,
        )
        vecs, mode = await svc.embed_texts(
            ["hello world"], user_id="u1", access_token="tok"
        )
        assert mode == "gemini"
        assert len(vecs[0]) == EMBEDDING_DIM

    def fail_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(503, text="overloaded")

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(fail_handler)
    ) as client:
        svc = EmbeddingService(
            api_key_service=ApiKeyService(
                repository=FakeKeyRepoEmpty(),  # type: ignore[arg-type]
                settings=Settings(GEMINI_API_KEY="gemini-embed-key"),
            ),
            http_client=client,
        )
        vecs, mode = await svc.embed_texts(
            ["fallback test"], user_id="u1", access_token="tok"
        )
        assert mode == "local_hash"
        assert len(vecs[0]) == EMBEDDING_DIM


@pytest.fixture()
def docs_client(monkeypatch: pytest.MonkeyPatch):
    repo = FakeDocumentRepository(
        storage_blobs={
            "user-1/guide.txt": b"OmniChat supports pgvector RAG over private user-documents storage.",
            "user-1/empty.txt": b"   ",
            "user-1/bad.pdf": b"not-a-valid-pdf",
        }
    )
    embeddings = EmbeddingService(
        api_key_service=ApiKeyService(
            repository=FakeKeyRepoEmpty(),  # type: ignore[arg-type]
            settings=Settings(),
        )
    )
    service = DocumentService(
        repository=repo,  # type: ignore[arg-type]
        embedding_service=embeddings,
    )

    monkeypatch.setattr(
        auth_dependencies,
        "verify_supabase_jwt",
        lambda token: AuthenticatedUser(
            id="user-1", email="ada@example.com", access_token=token
        ),
    )
    app.dependency_overrides[get_document_service] = lambda: service
    try:
        yield TestClient(app), repo
    finally:
        app.dependency_overrides.clear()


def test_register_document_validation_and_user_prefix_guard(docs_client) -> None:
    client, _ = docs_client
    headers = {"Authorization": "Bearer user-jwt"}

    # Invalid MIME type -> 400
    bad_mime = client.post(
        "/api/v1/documents",
        headers=headers,
        json={
            "filename": "script.sh",
            "mime_type": "application/x-sh",
            "file_size": 120,
            "storage_path": "user-1/script.sh",
        },
    )
    assert bad_mime.status_code == 400
    assert bad_mime.json()["detail"]["error"]["code"] == "unsupported_mime_type"

    # >50 MB -> 422
    too_large = client.post(
        "/api/v1/documents",
        headers=headers,
        json={
            "filename": "huge.pdf",
            "mime_type": "application/pdf",
            "file_size": 52_428_801,
            "storage_path": "user-1/huge.pdf",
        },
    )
    assert too_large.status_code == 422

    # Another user's storage_path -> 403
    wrong_owner = client.post(
        "/api/v1/documents",
        headers=headers,
        json={
            "filename": "stolen.txt",
            "mime_type": "text/plain",
            "file_size": 50,
            "storage_path": "user-2/stolen.txt",
        },
    )
    assert wrong_owner.status_code == 403
    assert wrong_owner.json()["detail"]["error"]["code"] == "invalid_storage_path"


def test_process_document_ready_search_and_delete(docs_client) -> None:
    client, repo = docs_client
    headers = {"Authorization": "Bearer user-jwt"}

    reg = client.post(
        "/api/v1/documents",
        headers=headers,
        json={
            "filename": "guide.txt",
            "mime_type": "text/plain",
            "file_size": 67,
            "storage_path": "user-1/guide.txt",
        },
    )
    assert reg.status_code == 201
    doc_id = reg.json()["id"]
    assert reg.json()["status"] == "pending"

    proc = client.post(f"/api/v1/documents/{doc_id}/process", headers=headers)
    assert proc.status_code == 200
    proc_body = proc.json()
    assert proc_body["status"] == "ready"
    assert proc_body["chunk_count"] >= 1
    assert len(repo._chunks) == proc_body["chunk_count"]
    assert repo._chunks[0]["metadata"]["embedding_mode"] == "local_hash"
    assert len(repo._chunks[0]["embedding"].split(",")) == EMBEDDING_DIM

    search = client.post(
        "/api/v1/documents/search",
        headers=headers,
        json={"query": "How does OmniChat RAG work?", "top_k": 3},
    )
    assert search.status_code == 200
    hits = search.json()
    assert len(hits) == 1
    assert hits[0]["document_id"] == doc_id
    assert hits[0]["filename"] == "guide.txt"
    assert hits[0]["similarity"] == pytest.approx(0.91)
    assert len(repo.rpc_calls) == 1

    deleted = client.delete(f"/api/v1/documents/{doc_id}", headers=headers)
    assert deleted.status_code == 204
    assert "user-1/guide.txt" in repo.deleted_storage_paths
    assert client.get("/api/v1/documents", headers=headers).json() == []


def test_process_empty_or_corrupt_document_marks_failed(docs_client) -> None:
    client, _ = docs_client
    headers = {"Authorization": "Bearer user-jwt"}

    reg = client.post(
        "/api/v1/documents",
        headers=headers,
        json={
            "filename": "bad.pdf",
            "mime_type": "application/pdf",
            "file_size": 15,
            "storage_path": "user-1/bad.pdf",
        },
    )
    doc_id = reg.json()["id"]

    proc = client.post(f"/api/v1/documents/{doc_id}/process", headers=headers)
    assert proc.status_code == 200
    assert proc.json()["status"] == "failed"
    assert proc.json()["error_message"]
