-- ============================================================================
-- Eqovely v3.3: Listing Likes Feature & Deep Trigger Hardening
-- ============================================================================
-- Fixes discovered during deep audit:
--   1. Fixes private.sync_listing_flags_count() & private.release_expired_claims()
--      so SECURITY DEFINER trigger updates to public.listings are never rejected
--      by private.guard_listing_transitions() (which previously checked only
--      current_setting('role', true) = 'service_role').
--   2. Adds public.listing_likes table with strict user-owned RLS, FK index,
--      public.listings.likes_count column (protected against client tampering),
--      and automatic SECURITY DEFINER sync trigger.
--   3. Ensures pre-confirmed founder admin inserts also set is_verified = true.
-- ============================================================================

-- 1. Add likes_count to public.listings
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS likes_count integer NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_likes_count_nonnegative' AND conrelid = 'public.listings'::regclass
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_likes_count_nonnegative CHECK (likes_count >= 0);
  END IF;
END $$;

-- Enforce likes_count = 0 on new inserts
DROP POLICY IF EXISTS "listings_insert_owner" ON public.listings;
CREATE POLICY "listings_insert_owner" ON public.listings
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid())::text = owner_id
    AND status = 'available'
    AND claimer_id IS NULL
    AND flags = 0
    AND likes_count = 0
    AND moderation_status = 'approved'
  );

-- 2. Create public.listing_likes table with strict user-owned RLS
CREATE TABLE IF NOT EXISTS public.listing_likes (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);

ALTER TABLE public.listing_likes ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_listing_likes_listing_id
  ON public.listing_likes (listing_id);

REVOKE ALL ON TABLE public.listing_likes FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON TABLE public.listing_likes TO authenticated;

DROP POLICY IF EXISTS "listing_likes_select_own" ON public.listing_likes;
CREATE POLICY "listing_likes_select_own" ON public.listing_likes
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "listing_likes_insert_own" ON public.listing_likes;
CREATE POLICY "listing_likes_insert_own" ON public.listing_likes
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "listing_likes_delete_own" ON public.listing_likes;
CREATE POLICY "listing_likes_delete_own" ON public.listing_likes
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- 3. Harden private.guard_listing_transitions()
--    - Blocks direct client tampering on likes_count, flags, status, claimer_id, owner_id, moderation_*
--    - Allows service_role, postgres pg_cron maintenance, and nested private triggers
--      (pg_trigger_depth() > 1 AND app.bypass_listing_guard = 'on')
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
    IF NEW.likes_count IS DISTINCT FROM OLD.likes_count THEN
      RAISE EXCEPTION 'Cannot modify likes_count directly';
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

-- 4. Fix private.sync_listing_flags_count() to bypass listing guard cleanly
CREATE OR REPLACE FUNCTION private.sync_listing_flags_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_listing_id uuid;
  v_count integer;
BEGIN
  v_listing_id := COALESCE(NEW.listing_id, OLD.listing_id);
  SELECT count(*)::integer INTO v_count
  FROM public.listing_flags
  WHERE listing_id = v_listing_id;

  PERFORM set_config('app.bypass_listing_guard', 'on', true);
  UPDATE public.listings
  SET
    flags = v_count,
    moderation_status = CASE
      WHEN v_count >= 3 AND moderation_status = 'approved' THEN 'flagged'
      ELSE moderation_status
    END,
    updated_at = now()
  WHERE id = v_listing_id;
  PERFORM set_config('app.bypass_listing_guard', 'off', true);

  RETURN COALESCE(NEW, OLD);
END;
$$;
REVOKE ALL ON FUNCTION private.sync_listing_flags_count() FROM PUBLIC, anon, authenticated;

-- 5. Add private.sync_listing_likes_count() trigger
CREATE OR REPLACE FUNCTION private.sync_listing_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_listing_id uuid;
  v_count integer;
BEGIN
  v_listing_id := COALESCE(NEW.listing_id, OLD.listing_id);
  SELECT count(*)::integer INTO v_count
  FROM public.listing_likes
  WHERE listing_id = v_listing_id;

  PERFORM set_config('app.bypass_listing_guard', 'on', true);
  UPDATE public.listings
  SET likes_count = v_count
  WHERE id = v_listing_id;
  PERFORM set_config('app.bypass_listing_guard', 'off', true);

  RETURN COALESCE(NEW, OLD);
END;
$$;
REVOKE ALL ON FUNCTION private.sync_listing_likes_count() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_listing_likes_count ON public.listing_likes;
CREATE TRIGGER trg_sync_listing_likes_count
  AFTER INSERT OR DELETE ON public.listing_likes
  FOR EACH ROW EXECUTE FUNCTION private.sync_listing_likes_count();

-- 6. Update private.release_expired_claims() for explicit guard opt-in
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

    PERFORM set_config('app.bypass_listing_guard', 'on', true);
    UPDATE public.listings
    SET status = 'available',
        claimer_id = NULL,
        claim_reason = NULL,
        updated_at = now()
    WHERE id = v_rec.listing_id
      AND status IN ('pending', 'claimed');
    PERFORM set_config('app.bypass_listing_guard', 'off', true);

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

-- 7. Ensure pre-confirmed founder admin signup also marks is_verified = true
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_raw_username text;
  v_username text;
  v_account_type text;
  v_role text;
BEGIN
  v_raw_username := NULLIF(regexp_replace(COALESCE(NEW.raw_user_meta_data ->> 'username', ''), '[^a-zA-Z0-9_]', '', 'g'), '');
  IF v_raw_username IS NULL OR length(v_raw_username) < 3 THEN
    v_raw_username := 'user_' || left(replace(NEW.id::text, '-', ''), 8);
  END IF;
  v_username := left(v_raw_username, 25);

  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = lower(v_username)) THEN
    v_username := left(v_username, 18) || '_' || left(replace(NEW.id::text, '-', ''), 6);
  END IF;

  v_account_type := NEW.raw_user_meta_data ->> 'account_type';
  IF v_account_type NOT IN (
    'Individual Donor',
    'Corporate/Lab Donor',
    'School/Non-Profit Recipient',
    'Individual Recipient'
  ) THEN
    v_account_type := NULL;
  END IF;

  v_role := CASE
    WHEN COALESCE(NEW.raw_app_meta_data ->> 'role', 'user') = 'admin' THEN 'admin'
    ELSE 'user'
  END;

  INSERT INTO public.profiles (
    id, username, org_name, account_type, region, avatar_url, role, is_verified
  ) VALUES (
    NEW.id,
    v_username,
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'org_name', '')), ''),
    v_account_type,
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'region', '')), ''),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', ''),
    v_role,
    v_role = 'admin'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profile_private (
    user_id, email, phone, institution_domain, tax_id
  ) VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), ''),
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'institution_domain', '')), ''),
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'tax_id', '')), '')
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;
