-- =============================================================================
-- OmniChat Migration 0002: Private RAG Storage Bucket & Object RLS Policies
-- =============================================================================
-- Configures the private 'user-documents' bucket (50 MB max per object) and
-- isolates objects per user at path prefix '{user_id}/*'.
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'user-documents',
    'user-documents',
    FALSE,
    52428800,
    ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/csv',
        'text/plain'
    ]
)
ON CONFLICT (id) DO NOTHING;

-- Authenticated users can upload objects only inside their own {user_id}/ folder
DROP POLICY IF EXISTS "user_documents_insert_own" ON storage.objects;
CREATE POLICY "user_documents_insert_own"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'user-documents'
        AND (storage.foldername(name))[1] = (select auth.uid())::text
    );

-- Authenticated users can read objects only inside their own {user_id}/ folder
DROP POLICY IF EXISTS "user_documents_select_own" ON storage.objects;
CREATE POLICY "user_documents_select_own"
    ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'user-documents'
        AND (storage.foldername(name))[1] = (select auth.uid())::text
    );

-- Authenticated users can delete objects only inside their own {user_id}/ folder
DROP POLICY IF EXISTS "user_documents_delete_own" ON storage.objects;
CREATE POLICY "user_documents_delete_own"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'user-documents'
        AND (storage.foldername(name))[1] = (select auth.uid())::text
    );
