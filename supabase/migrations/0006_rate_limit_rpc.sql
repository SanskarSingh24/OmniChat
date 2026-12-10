-- =============================================================================
-- OmniChat Migration 0006: Atomic Stateless Rate-Limit RPC
-- =============================================================================
-- Atomic fixed-window counter backed by public.rate_limits for serverless
-- Vercel deployments. Executable strictly by service_role.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.check_rate_limit(
    p_key text,
    p_limit integer,
    p_window_seconds integer
)
RETURNS TABLE (
    allowed boolean,
    current_count integer,
    retry_after_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_window_start TIMESTAMPTZ;
    v_count INTEGER;
    v_window_end TIMESTAMPTZ;
BEGIN
    INSERT INTO public.rate_limits (key, window_start, request_count)
    VALUES (p_key, NOW(), 1)
    ON CONFLICT (key) DO UPDATE
    SET
        window_start = CASE
            WHEN public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= NOW()
                THEN NOW()
            ELSE public.rate_limits.window_start
        END,
        request_count = CASE
            WHEN public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= NOW()
                THEN 1
            ELSE public.rate_limits.request_count + 1
        END
    RETURNING public.rate_limits.window_start, public.rate_limits.request_count
    INTO v_window_start, v_count;

    v_window_end := v_window_start + make_interval(secs => p_window_seconds);
    allowed := (v_count <= p_limit);
    current_count := v_count;

    IF allowed THEN
        retry_after_seconds := 0;
    ELSE
        retry_after_seconds := GREATEST(
            1,
            CEIL(EXTRACT(EPOCH FROM (v_window_end - NOW())))::integer
        );
    END IF;

    RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO service_role;
