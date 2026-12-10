-- =============================================================================
-- OmniChat Seed Data
-- =============================================================================
-- Initial AI provider and unified model registry seed data.
-- Idempotent: safe to run repeatedly via ON CONFLICT DO NOTHING.
-- Prerequisites: Run supabase/migrations/0001_initial_schema.sql first.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. AI Providers
-- -----------------------------------------------------------------------------
INSERT INTO public.ai_providers (id, name, access_mode, base_url, is_enabled, status)
VALUES
    ('ollama', 'Ollama (Local)', 'local', 'http://localhost:11434', TRUE, 'operational'),
    ('openrouter', 'OpenRouter', 'cloud', 'https://openrouter.ai/api/v1', TRUE, 'operational'),
    ('gemini', 'Google Gemini', 'cloud', 'https://generativelanguage.googleapis.com/v1beta', TRUE, 'operational'),
    ('groq', 'Groq', 'cloud', 'https://api.groq.com/openai/v1', TRUE, 'operational')
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Unified AI Models Registry
-- -----------------------------------------------------------------------------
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
    -- Local Models (Direct browser-to-Ollama inference)
    (
        'ollama/qwen2.5',
        'ollama',
        'qwen2.5',
        'Qwen 2.5 (Local)',
        'local',
        32768,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'ollama/llama3.1',
        'ollama',
        'llama3.1',
        'Llama 3.1 (Local)',
        'local',
        131072,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'ollama/gemma',
        'ollama',
        'gemma2',
        'Gemma 2 (Local)',
        'local',
        8192,
        TRUE,
        FALSE,
        FALSE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'ollama/mistral',
        'ollama',
        'mistral',
        'Mistral (Local)',
        'local',
        32768,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),

    -- Cloud Models (FastAPI SSE streaming)
    (
        'gemini/gemini-2.5-flash',
        'gemini',
        'gemini-2.5-flash',
        'Gemini 2.5 Flash',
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
    ),
    (
        'openrouter/deepseek-r1-free',
        'openrouter',
        'deepseek/deepseek-r1:free',
        'DeepSeek R1 Free (OpenRouter)',
        'cloud',
        65536,
        TRUE,
        FALSE,
        FALSE,
        TRUE,
        TRUE,
        'operational'
    )
ON CONFLICT (id) DO NOTHING;
