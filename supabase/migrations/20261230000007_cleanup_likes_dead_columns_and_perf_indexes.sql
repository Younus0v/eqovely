-- ============================================================================
-- Eqovely v3.5: Performance Optimization, Remove Likes, Drop Dead Legacy Columns & Duplicate Indexes
-- ============================================================================

-- 1. Remove listing_likes feature cleanly (table, trigger, function, column)
DROP TRIGGER IF EXISTS trg_sync_listing_likes_count ON public.listing_likes;
DROP FUNCTION IF EXISTS private.sync_listing_likes_count();
DROP TABLE IF EXISTS public.listing_likes;

DROP POLICY IF EXISTS "listings_insert_owner" ON public.listings;
CREATE POLICY "listings_insert_owner" ON public.listings
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid())::text = owner_id
    AND status = 'available'
    AND claimer_id IS NULL
    AND flags = 0
    AND moderation_status = 'approved'
  );

ALTER TABLE public.listings
  DROP CONSTRAINT IF EXISTS listings_likes_count_nonnegative,
  DROP COLUMN IF EXISTS likes_count;

-- Update guard_listing_transitions without likes_count reference
CREATE OR REPLACE FUNCTION private.guard_listing_transitions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role text := COALESCE(current_setting('role', true), '');
  v_is_admin boolean;
BEGIN
  IF v_role = 'service_role'
     OR (session_user IN ('postgres', 'supabase_admin') AND v_role NOT IN ('anon', 'authenticated'))
     OR (pg_trigger_depth() > 1 AND current_setting('app.bypass_listing_guard', true) = 'on')
  THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  v_is_admin := COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
  IF NOT v_is_admin THEN
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'Cannot reassign listing owner';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Listing status transitions must go through the transfer handshake';
    END IF;
    IF NEW.claimer_id IS DISTINCT FROM OLD.claimer_id THEN
      RAISE EXCEPTION 'Cannot modify claimer directly';
    END IF;
    IF NEW.flags IS DISTINCT FROM OLD.flags THEN
      RAISE EXCEPTION 'Cannot modify flags directly';
    END IF;
    IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
       OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note THEN
      RAISE EXCEPTION 'Only administrators can change moderation status';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.guard_listing_transitions() FROM PUBLIC, anon, authenticated;

-- 2. Drop dead legacy v1 columns from public.listings
ALTER TABLE public.listings
  DROP COLUMN IF EXISTS show_pin,
  DROP COLUMN IF EXISTS is_verified,
  DROP COLUMN IF EXISTS transfers_completed,
  DROP COLUMN IF EXISTS city_zip;

-- 3. Drop duplicate/legacy indexes that slow writes
DROP INDEX IF EXISTS public.idx_messages_listing_id;
DROP INDEX IF EXISTS public.idx_notifications_recipient;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_username_key;
ALTER TABLE public.listing_flags DROP CONSTRAINT IF EXISTS listing_flags_listing_id_user_email_key;

-- 4. Add composite indexes for sub-millisecond marketplace & inbox queries
CREATE INDEX IF NOT EXISTS idx_listings_public_feed
  ON public.listings (status, created_at DESC)
  WHERE moderation_status <> 'removed';

CREATE INDEX IF NOT EXISTS idx_messages_receiver_created
  ON public.messages (receiver_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_sender_created
  ON public.messages (sender_id, created_at DESC);

-- 5. Backfill any listing missing a listing_contacts row from profile_private
INSERT INTO public.listing_contacts (listing_id, owner_id, contact_email, contact_phone)
SELECT
  l.id,
  pp.user_id,
  pp.email,
  pp.phone
FROM public.listings l
JOIN public.profile_private pp ON pp.user_id::text = l.owner_id
LEFT JOIN public.listing_contacts lc ON lc.listing_id = l.id
WHERE lc.listing_id IS NULL
ON CONFLICT (listing_id) DO NOTHING;

-- 6. Refresh Postgres query planner statistics
ANALYZE public.listings;
ANALYZE public.listing_claims;
ANALYZE public.listing_contacts;
ANALYZE public.listing_flags;
ANALYZE public.saved_listings;
ANALYZE public.messages;
ANALYZE public.notifications;
ANALYZE public.profiles;
ANALYZE public.profile_private;
