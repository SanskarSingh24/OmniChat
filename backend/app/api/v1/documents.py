"""RAG document registration, processing, and semantic search API routes."""

from fastapi import APIRouter, Depends, Query, Response, status

from app.auth.dependencies import get_current_user
from app.auth.jwt import AuthenticatedUser
from app.rag.prompt_builder import build_rag_context
from app.schemas.documents import (
    DocumentRegisterRequest,
    DocumentResponse,
    DocumentSearchRequest,
    RagContextResponse,
    RetrievedChunk,
)
from app.security.rate_limiter import rate_limit
from app.services.document_service import DocumentService

router = APIRouter(prefix="/documents")


def get_document_service() -> DocumentService:
    """Provide a DocumentService instance (overridable in tests)."""
    return DocumentService()


@router.get("", response_model=list[DocumentResponse])
async def list_documents(
    project_id: str | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: DocumentService = Depends(get_document_service),
) -> list[DocumentResponse]:
    """List documents owned by the authenticated user."""
    return await service.list_documents(current_user, project_id=project_id)


@router.post(
    "",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register_document(
    payload: DocumentRegisterRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: DocumentService = Depends(get_document_service),
) -> DocumentResponse:
    """Register a document uploaded directly to Supabase Storage."""
    return await service.register_document(current_user, payload)


@router.post(
    "/{document_id}/process",
    response_model=DocumentResponse,
    dependencies=[
        Depends(rate_limit("document_process", limit=10, window_seconds=60))
    ],
)
async def process_document(
    document_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: DocumentService = Depends(get_document_service),
) -> DocumentResponse:
    """Download, parse, chunk, embed, and index a registered document."""
    return await service.process_document(current_user, document_id)


@router.post("/search", response_model=list[RetrievedChunk])
async def search_documents(
    payload: DocumentSearchRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: DocumentService = Depends(get_document_service),
) -> list[RetrievedChunk]:
    """Perform semantic similarity search across the user's indexed documents."""
    return await service.search_chunks(current_user, payload)


@router.post("/context", response_model=RagContextResponse)
async def build_rag_context_endpoint(
    payload: DocumentSearchRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: DocumentService = Depends(get_document_service),
) -> RagContextResponse:
    """Retrieve matching chunks and return grounded system prompt + numbered citations."""
    chunks = await service.search_chunks(current_user, payload)
    system_prompt, citations = build_rag_context(chunks)
    return RagContextResponse(system_prompt=system_prompt, citations=citations)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: DocumentService = Depends(get_document_service),
) -> Response:
    """Delete a document record and best-effort remove its Storage object."""
    await service.delete_document(current_user, document_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
