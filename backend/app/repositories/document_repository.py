"""User-scoped RLS repository for `documents`, `document_chunks`, and Storage."""

from typing import Any

from app.database.supabase_client import SupabaseRestClient


class DocumentRepository:
    """Data-access layer for RAG documents, chunks, and pgvector RPC search."""

    def __init__(self, client: SupabaseRestClient | None = None) -> None:
        self._client = client or SupabaseRestClient()

    async def list_documents(
        self,
        user_id: str,
        access_token: str,
        *,
        project_id: str | None = None,
    ) -> list[dict[str, Any]]:
        """List documents owned by the user ordered by `created_at` descending."""
        params: dict[str, str] = {
            "user_id": f"eq.{user_id}",
            "select": "*",
            "order": "created_at.desc",
        }
        if project_id:
            params["project_id"] = f"eq.{project_id}"
        return await self._client.select(
            "documents", params=params, access_token=access_token
        )

    async def get_document(
        self, document_id: str, access_token: str
    ) -> dict[str, Any] | None:
        """Fetch a single document by ID (scoped by Supabase RLS)."""
        rows = await self._client.select(
            "documents",
            params={"id": f"eq.{document_id}", "select": "*"},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def create_document(
        self, user_id: str, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Register a `pending` document row owned by `user_id`."""
        rows = await self._client.insert(
            "documents",
            json_body={"user_id": user_id, "status": "pending", **payload},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def update_document_status(
        self,
        document_id: str,
        access_token: str,
        status: str,
        *,
        error_message: str | None = None,
    ) -> dict[str, Any] | None:
        """Update document ingestion status and optional error message."""
        rows = await self._client.update(
            "documents",
            params={"id": f"eq.{document_id}"},
            json_body={"status": status, "error_message": error_message},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def delete_document(
        self, document_id: str, access_token: str
    ) -> dict[str, Any] | None:
        """Delete a document row and return the deleted record if it existed."""
        rows = await self._client.delete(
            "documents",
            params={"id": f"eq.{document_id}"},
            access_token=access_token,
        )
        return rows[0] if rows else None

    async def delete_document_chunks(
        self, document_id: str, access_token: str
    ) -> None:
        """Remove prior chunks for a document (for idempotent reprocessing)."""
        await self._client.delete(
            "document_chunks",
            params={"document_id": f"eq.{document_id}"},
            access_token=access_token,
        )

    async def insert_document_chunks(
        self, chunks: list[dict[str, Any]], access_token: str
    ) -> None:
        """Insert chunk rows into `public.document_chunks` in batches."""
        batch_size = 50
        for start in range(0, len(chunks), batch_size):
            batch = chunks[start : start + batch_size]
            await self._client.insert(
                "document_chunks",
                json_body=batch,
                access_token=access_token,
            )

    async def download_storage_object(
        self, bucket: str, storage_path: str, access_token: str
    ) -> bytes:
        """Download raw file bytes from private Supabase Storage."""
        return await self._client.download_storage_object(
            bucket, storage_path, access_token
        )

    async def delete_storage_object(
        self, bucket: str, storage_path: str, access_token: str
    ) -> None:
        """Best-effort delete of an object from private Supabase Storage."""
        await self._client.delete_storage_object(bucket, storage_path, access_token)

    async def match_chunks(
        self,
        *,
        query_embedding: str,
        match_count: int,
        filter_document_ids: list[str] | None,
        access_token: str,
    ) -> list[dict[str, Any]]:
        """Invoke `public.match_document_chunks` RPC with the user's JWT."""
        payload: dict[str, Any] = {
            "query_embedding": query_embedding,
            "match_count": match_count,
            "filter_document_ids": filter_document_ids,
            "similarity_threshold": 0.0,
        }
        result = await self._client.rpc(
            "match_document_chunks", payload, access_token
        )
        return result if isinstance(result, list) else []
