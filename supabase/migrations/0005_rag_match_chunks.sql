-- =============================================================================
-- OmniChat Migration 0005: pgvector Semantic Search RPC
-- =============================================================================
-- Idempotent similarity search function over public.document_chunks.
-- Uses SECURITY INVOKER so PostgreSQL RLS is enforced using the caller's JWT.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.match_document_chunks(
    query_embedding vector(768),
    match_count integer DEFAULT 5,
    filter_document_ids uuid[] DEFAULT NULL,
    similarity_threshold double precision DEFAULT 0.0
)
RETURNS TABLE (
    chunk_id uuid,
    document_id uuid,
    filename text,
    chunk_index integer,
    content text,
    metadata jsonb,
    similarity double precision
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
    SELECT
        dc.id AS chunk_id,
        dc.document_id,
        d.filename,
        dc.chunk_index,
        dc.content,
        dc.metadata,
        1 - (dc.embedding <=> query_embedding) AS similarity
    FROM public.document_chunks dc
    INNER JOIN public.documents d ON d.id = dc.document_id
    WHERE dc.user_id = (select auth.uid())
      AND d.status = 'ready'
      AND dc.embedding IS NOT NULL
      AND (
          filter_document_ids IS NULL
          OR cardinality(filter_document_ids) = 0
          OR dc.document_id = ANY(filter_document_ids)
      )
      AND (1 - (dc.embedding <=> query_embedding)) >= similarity_threshold
    ORDER BY dc.embedding <=> query_embedding ASC
    LIMIT GREATEST(COALESCE(match_count, 5), 1);
$$;

GRANT EXECUTE ON FUNCTION public.match_document_chunks(vector, integer, uuid[], double precision) TO authenticated;
