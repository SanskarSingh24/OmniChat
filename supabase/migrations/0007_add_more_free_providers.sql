-- =============================================================================
-- OmniChat Migration 0007: Expand Free Cloud Providers (Mistral, NVIDIA, Cohere)
-- =============================================================================
-- Idempotently adds Mistral AI, NVIDIA NIM, and Cohere OpenAI-compatible
-- providers plus starter free-tier models (and Kimi K2.6 Free on OpenRouter).
-- =============================================================================

-- 1. Cloud Providers
INSERT INTO public.ai_providers (
    id,
    name,
    access_mode,
    base_url,
    is_enabled,
    status
)
VALUES
    (
        'mistral',
        'Mistral AI',
        'cloud',
        'https://api.mistral.ai/v1',
        TRUE,
        'operational'
    ),
    (
        'nvidia',
        'NVIDIA NIM',
        'cloud',
        'https://integrate.api.nvidia.com/v1',
        TRUE,
        'operational'
    ),
    (
        'cohere',
        'Cohere',
        'cloud',
        'https://api.cohere.ai/compatibility/v1',
        TRUE,
        'operational'
    )
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    access_mode = EXCLUDED.access_mode,
    base_url = EXCLUDED.base_url,
    is_enabled = TRUE,
    status = 'operational';

-- 2. Starter Free-Tier Cloud Models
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
        'mistral/mistral-small-latest',
        'mistral',
        'mistral-small-latest',
        'Mistral Small',
        'cloud',
        32768,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'mistral/codestral-latest',
        'mistral',
        'codestral-latest',
        'Codestral (Coding)',
        'cloud',
        256000,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'nvidia/kimi-k3.1-pro',
        'nvidia',
        'moonshotai/kimi-k3.1-pro',
        'Kimi K3.1 Pro (NVIDIA)',
        'cloud',
        1000000,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'nvidia/nemotron-3.5-lightning',
        'nvidia',
        'nvidia/nemotron-3.5-lightning-30b-a3b',
        'Nemotron 3.5 Lightning (NVIDIA)',
        'cloud',
        131072,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'cohere/command-a',
        'cohere',
        'command-a-03-2025',
        'Cohere Command A',
        'cloud',
        256000,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    ),
    (
        'openrouter/kimi-k2.6-free',
        'openrouter',
        'moonshotai/kimi-k2.6:free',
        'Kimi K2.6 (Free)',
        'cloud',
        262144,
        TRUE,
        FALSE,
        TRUE,
        TRUE,
        TRUE,
        'operational'
    )
ON CONFLICT (id) DO UPDATE SET
    provider_id = EXCLUDED.provider_id,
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
