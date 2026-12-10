"""Service layer orchestrating RAG document ingestion and pgvector search."""

import logging

from fastapi import HTTPException, status

from app.auth.jwt import AuthenticatedUser
from app.rag.chunker import chunk_sections
from app.rag.embeddings import EmbeddingService, format_pgvector
from app.rag.parser import ALLOWED_MIME_TYPES, DocumentParseError, extract_text
from app.repositories.document_repository import DocumentRepository
from app.schemas.documents import (
    DocumentRegisterRequest,
    DocumentResponse,
    DocumentSearchRequest,
    RetrievedChunk,
)

logger = logging.getLogger("omnichat.services.document")

STORAGE_BUCKET = "user-documents"


class DocumentService:
    """Manages 3-step document registration, parsing/indexing, and retrieval."""

    def __init__(
        self,
        *,
        repository: DocumentRepository | None = None,
        embedding_service: EmbeddingService | None = None,
    ) -> None:
        self._repo = repository or DocumentRepository()
        self._embeddings = embedding_service or EmbeddingService()

    @staticmethod
    def _not_found() -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": {
                    "code": "document_not_found",
                    "message": "Document not found.",
                }
            },
        )

    async def list_documents(
        self, user: AuthenticatedUser, *, project_id: str | None = None
    ) -> list[DocumentResponse]:
        rows = await self._repo.list_documents(
            user.id, user.access_token, project_id=project_id
        )
        return [DocumentResponse.model_validate(r) for r in rows]

    async def get_document(
        self, user: AuthenticatedUser, document_id: str
    ) -> DocumentResponse:
        row = await self._repo.get_document(document_id, user.access_token)
        if not row:
            raise self._not_found()
        return DocumentResponse.model_validate(row)

    async def register_document(
        self, user: AuthenticatedUser, request: DocumentRegisterRequest
    ) -> DocumentResponse:
        if request.mime_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error": {
                        "code": "unsupported_mime_type",
                        "message": f"Unsupported document MIME type '{request.mime_type}'.",
                    }
                },
            )

        normalized_path = request.storage_path.lstrip("/")
        expected_prefix = f"{user.id}/"
        if not normalized_path.startswith(expected_prefix) or ".." in normalized_path.split("/"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "error": {
                        "code": "invalid_storage_path",
                        "message": "Storage path must belong to the authenticated user.",
                    }
                },
            )

        row = await self._repo.create_document(
            user.id,
            user.access_token,
            {
                "filename": request.filename,
                "mime_type": request.mime_type,
                "file_size": request.file_size,
                "storage_path": normalized_path,
                "project_id": request.project_id,
            },
        )
        if not row:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error": {
                        "code": "document_register_failed",
                        "message": "Failed to register document.",
                    }
                },
            )
        return DocumentResponse.model_validate(row)

    async def process_document(
        self, user: AuthenticatedUser, document_id: str
    ) -> DocumentResponse:
        doc = await self._repo.get_document(document_id, user.access_token)
        if not doc:
            raise self._not_found()

        await self._repo.update_document_status(
            document_id, user.access_token, "processing", error_message=None
        )

        try:
            file_bytes = await self._repo.download_storage_object(
                STORAGE_BUCKET, str(doc["storage_path"]), user.access_token
            )
            sections = extract_text(
                file_bytes, str(doc["mime_type"]), str(doc["filename"])
            )
            chunks = chunk_sections(sections)
            if not chunks:
                raise DocumentParseError("Document yielded zero text chunks.")

            texts = [str(c["content"]) for c in chunks]
            vectors, embedding_mode = await self._embeddings.embed_texts(
                texts, user_id=user.id, access_token=user.access_token
            )

            await self._repo.delete_document_chunks(document_id, user.access_token)

            chunk_rows = [
                {
                    "document_id": document_id,
                    "user_id": user.id,
                    "chunk_index": chunk["chunk_index"],
                    "content": chunk["content"],
                    "metadata": {
                        **chunk["metadata"],
                        "embedding_mode": embedding_mode,
                    },
                    "embedding": format_pgvector(vec),
                }
                for chunk, vec in zip(chunks, vectors)
            ]
            await self._repo.insert_document_chunks(chunk_rows, user.access_token)

            ready_row = await self._repo.update_document_status(
                document_id, user.access_token, "ready", error_message=None
            )
            result_row = ready_row or {**doc, "status": "ready", "error_message": None}
            return DocumentResponse.model_validate(
                {**result_row, "chunk_count": len(chunk_rows)}
            )
        except DocumentParseError as exc:
            err_msg = str(exc)[:500]
            failed_row = await self._repo.update_document_status(
                document_id, user.access_token, "failed", error_message=err_msg
            )
            result_row = failed_row or {
                **doc,
                "status": "failed",
                "error_message": err_msg,
            }
            return DocumentResponse.model_validate(result_row)
        except HTTPException as exc:
            err_msg = "Failed to download or store document data."
            if isinstance(exc.detail, dict):
                err_obj = exc.detail.get("error")
                if isinstance(err_obj, dict) and isinstance(err_obj.get("message"), str):
                    err_msg = err_obj["message"][:500]
            failed_row = await self._repo.update_document_status(
                document_id, user.access_token, "failed", error_message=err_msg
            )
            result_row = failed_row or {
                **doc,
                "status": "failed",
                "error_message": err_msg,
            }
            return DocumentResponse.model_validate(result_row)
        except Exception as exc:
            logger.error(
                "Document processing failed for id=%s (%s)",
                document_id,
                type(exc).__name__,
            )
            err_msg = "Unexpected error while processing document."
            failed_row = await self._repo.update_document_status(
                document_id, user.access_token, "failed", error_message=err_msg
            )
            result_row = failed_row or {
                **doc,
                "status": "failed",
                "error_message": err_msg,
            }
            return DocumentResponse.model_validate(result_row)

    async def delete_document(
        self, user: AuthenticatedUser, document_id: str
    ) -> None:
        deleted = await self._repo.delete_document(document_id, user.access_token)
        if not deleted:
            raise self._not_found()
        storage_path = deleted.get("storage_path")
        if isinstance(storage_path, str) and storage_path:
            await self._repo.delete_storage_object(
                STORAGE_BUCKET, storage_path, user.access_token
            )

    async def search_chunks(
        self, user: AuthenticatedUser, request: DocumentSearchRequest
    ) -> list[RetrievedChunk]:
        query_vec, _ = await self._embeddings.embed_query(
            request.query, user_id=user.id, access_token=user.access_token
        )
        rows = await self._repo.match_chunks(
            query_embedding=format_pgvector(query_vec),
            match_count=request.top_k,
            filter_document_ids=request.document_ids,
            access_token=user.access_token,
        )
        return [RetrievedChunk.model_validate(r) for r in rows]
