-- Eqovely Migration 10: Lightweight Production Client Error Monitoring
-- Captures uncaught UI crashes and unhandled promise rejections privately for Admin review.
-- Strictly admin-only SELECT/DELETE; bounded payload lengths; 30-day retention helper.

CREATE TABLE IF NOT EXISTS public.client_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL CHECK (source IN ('error_boundary', 'window_error', 'unhandled_rejection', 'manual')),
  message text NOT NULL CHECK (char_length(message) <= 600),
  stack text CHECK (stack IS NULL OR char_length(stack) <= 3000),
  route text CHECK (route IS NULL OR char_length(route) <= 300),
  user_id uuid,
  user_agent text CHECK (user_agent IS NULL OR char_length(user_agent) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_errors_created_at
  ON public.client_errors (created_at DESC);

ALTER TABLE public.client_errors ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.client_errors TO authenticated;
GRANT INSERT ON public.client_errors TO anon;
GRANT ALL ON public.client_errors TO service_role;

DROP POLICY IF EXISTS client_errors_insert_public ON public.client_errors;
CREATE POLICY client_errors_insert_public
  ON public.client_errors
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    user_id IS NULL OR user_id = (SELECT auth.uid())
  );

DROP POLICY IF EXISTS client_errors_select_admin ON public.client_errors;
CREATE POLICY client_errors_select_admin
  ON public.client_errors
  FOR SELECT
  TO authenticated
  USING (
    ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

DROP POLICY IF EXISTS client_errors_delete_admin ON public.client_errors;
CREATE POLICY client_errors_delete_admin
  ON public.client_errors
  FOR DELETE
  TO authenticated
  USING (
    ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE OR REPLACE FUNCTION private.prune_old_client_errors()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  deleted_count integer := 0;
BEGIN
  DELETE FROM public.client_errors
  WHERE created_at < now() - interval '30 days';
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

ANALYZE public.client_errors;
