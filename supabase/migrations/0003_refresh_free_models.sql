-- =============================================================================
-- OmniChat Migration 0003: Refresh Free-Tier Cloud Model Registry
-- =============================================================================
-- Idempotently adds current free-tier Gemini and Groq cloud models and disables
-- the deprecated gemini/gemini-2.5-flash entry.
-- =============================================================================

INSERT INTO public.ai_models (
    id,
    provider_id,
    provider_model_id,
    display_name,
    access_mode,
    context_length,
    supports_streaming,
    supports_vision,
    supports_tools,
    is_free_tier_eligible,
    is_enabled,
    status
)
VALUES
    (
        'gemini/gemini-3.8-flash',
        'gemini',
        'gemini-3.8-flash',
        'Gemini 3.8 Flash',
        'cloud',
        1048576,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'gemini/gemini-4-hydrogen',
        'gemini',
        'gemini-4-hydrogen',
        'Gemini 4 Hydrogen',
        'cloud',
        1048576,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'groq/openai-gpt-oss-20b',
        'groq',
        'openai/gpt-oss-20b',
        'GPT-OSS 20B (Groq)',
        'cloud',
        128000,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'groq/llama-3.3-70b-versatile',
        'groq',
        'llama-3.3-70b-versatile',
        'Llama 3.3 70B Versatile (Groq)',
        'cloud',
        128000,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'groq/llama-3.1-8b-instant',
        'groq',
        'llama-3.1-8b-instant',
        'Llama 3.1 8B Instant (Groq)',
        'cloud',
        128000,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    )
ON CONFLICT (id) DO UPDATE SET
    provider_model_id = EXCLUDED.provider_model_id,
    display_name = EXCLUDED.display_name,
    access_mode = EXCLUDED.access_mode,
    context_length = EXCLUDED.context_length,
    supports_streaming = EXCLUDED.supports_streaming,
    supports_vision = EXCLUDED.supports_vision,
    supports_tools = EXCLUDED.supports_tools,
    is_free_tier_eligible = EXCLUDED.is_free_tier_eligible,
    is_enabled = TRUE,
    status = 'operational';

-- Disable deprecated Gemini 2.5 Flash
UPDATE public.ai_models
SET is_enabled = FALSE
WHERE id = 'gemini/gemini-2.5-flash';
