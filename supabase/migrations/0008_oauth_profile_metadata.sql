-- =============================================================================
-- Migration: 0008_oauth_profile_metadata.sql
-- Purpose: Ensure OAuth signups (Google & GitHub) extract `user_name`,
--          `preferred_username`, and `picture` cleanly into `public.profiles`.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    resolved_name TEXT;
    resolved_avatar TEXT;
BEGIN
    resolved_name := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'display_name'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'user_name'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'preferred_username'), ''),
        NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), '')
    );

    resolved_avatar := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'avatar_url'), ''),
        NULLIF(TRIM(NEW.raw_user_meta_data ->> 'picture'), '')
    );

    INSERT INTO public.profiles (id, email, display_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        LEFT(resolved_name, 100),
        resolved_avatar
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;
