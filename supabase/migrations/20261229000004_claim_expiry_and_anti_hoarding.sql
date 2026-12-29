-- Eqovely v3.2: 7-Day Claim Auto-Expiry, Anti-Hoarding Support & Scheduled Cleanup

ALTER TABLE public.listing_claims
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days');

CREATE INDEX IF NOT EXISTS idx_listing_claims_pending_expiry
  ON public.listing_claims (expires_at)
  WHERE status = 'pending';

CREATE OR REPLACE FUNCTION private.release_expired_claims()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_rec record;
  v_count integer := 0;
BEGIN
  FOR v_rec IN
    SELECT c.id AS claim_id, c.listing_id, c.owner_id, c.claimer_id, l.title
    FROM public.listing_claims c
    JOIN public.listings l ON l.id = c.listing_id
    WHERE c.status = 'pending'
      AND c.expires_at < now()
    FOR UPDATE OF c SKIP LOCKED
  LOOP
    DELETE FROM public.listing_claims WHERE id = v_rec.claim_id;

    UPDATE public.listings
    SET status = 'available',
        claimer_id = NULL,
        claim_reason = NULL,
        updated_at = now()
    WHERE id = v_rec.listing_id
      AND status IN ('pending', 'claimed');

    INSERT INTO public.notifications (recipient_id, type, message, listing_id, read)
    VALUES
      (
        v_rec.owner_id,
        'claim',
        format('The 7-day pickup window expired for "%s". Your listing is available again.', COALESCE(v_rec.title, 'your item')),
        v_rec.listing_id,
        false
      ),
      (
        v_rec.claimer_id,
        'claim',
        format('Your 7-day pickup reservation for "%s" expired and was automatically released.', COALESCE(v_rec.title, 'an item')),
        v_rec.listing_id,
        false
      );

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION private.release_expired_claims() FROM PUBLIC, anon, authenticated;

-- Schedule automatic hourly release of expired 7-day claims via pg_cron (Supabase Free)
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'eqovely-release-expired-claims') THEN
    PERFORM cron.unschedule('eqovely-release-expired-claims');
  END IF;
  PERFORM cron.schedule(
    'eqovely-release-expired-claims',
    '15 * * * *',
    'SELECT private.release_expired_claims();'
  );
END $$;
