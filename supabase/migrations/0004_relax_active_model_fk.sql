-- =============================================================================
-- OmniChat Migration 0004: Relax active_model_id FK on conversations
-- =============================================================================
-- Allows saving dynamically discovered local Ollama model IDs (e.g.
-- 'ollama/phi3:mini') on public.conversations without requiring a static row
-- in public.ai_models.
-- =============================================================================

ALTER TABLE public.conversations
    DROP CONSTRAINT IF EXISTS conversations_active_model_id_fkey;
