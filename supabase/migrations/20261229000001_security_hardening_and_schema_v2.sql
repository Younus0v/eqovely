-- ============================================================================
-- Eqovely — Security Hardening & Schema v2 Migration
-- ============================================================================
-- Fixes:
--   1. Drops ~40 tangled/permissive legacy RLS policies first
--   2. Drops unused public.global_stats (resolves critical rls_disabled advisory)
--   3. Revokes public EXECUTE on public.rls_auto_enable() (resolves lints 0028/0029)
--   4. Splits public directory profiles from private PII (profile_private)
--      + adds auth.users signup trigger so usernames & profiles stay in sync
--   5. Removes verification_pin, owner_phone, owner_email from public.listings
--      and moves PIN escrow into private-RLS public.listing_claims
--      and owner contact into RLS-scoped public.listing_contacts
--   6. Converts messages.read_by from text to text[], drops duplicate index,
--      and enables Supabase Realtime for public.messages & public.notifications
--   7. Installs clean, single-per-action (select auth.*)-optimized RLS policies
--   8. Adds server-side transition guards & automatic flag counting triggers
--   9. Hardens Storage buckets & user-folder-scoped Storage policies
-- ============================================================================

-- 0. Drop ALL legacy/tangled RLS policies on existing public tables FIRST
--    so dropping obsolete columns (profiles.email, listings.owner_email) succeeds
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'listings', 'listing_contacts', 'listing_claims',
        'listing_flags', 'messages', 'notifications',
        'profiles', 'profile_private'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- 1. Private schema for internal triggers (not exposed to PostgREST)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- 2. Revoke public EXECUTE on Supabase's event trigger helper
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'rls_auto_enable'
  ) THEN
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

-- 3. Drop unused global_stats table (0 rows; stats computed directly from listings)
DROP TABLE IF EXISTS public.global_stats;

-- 4. Profiles (public-safe directory) + Profile Private (PII, owner/admin only)
ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS email,
  ADD COLUMN IF NOT EXISTS org_name text,
  ADD COLUMN IF NOT EXISTS account_type text,
  ADD COLUMN IF NOT EXISTS region text,
  ADD COLUMN IF NOT EXISTS avatar_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_role_check' AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check CHECK (role IN ('user', 'admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_account_type_check' AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_account_type_check CHECK (
        account_type IS NULL OR account_type IN (
          'Individual Donor',
          'Corporate/Lab Donor',
          'School/Non-Profit Recipient',
          'Individual Recipient'
        )
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.profile_private (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  phone text,
  institution_domain text,
  tax_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profile_private ENABLE ROW LEVEL SECURITY;

-- 5. Listings, Listing Contacts (PII isolated), and Listing Claims (Server-side PIN escrow)
CREATE TABLE IF NOT EXISTS public.listing_contacts (
  listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  contact_email text,
  contact_phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.listing_contacts ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_listing_contacts_owner_id ON public.listing_contacts (owner_id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'listings' AND column_name = 'owner_email'
  ) THEN
    INSERT INTO public.listing_contacts (listing_id, owner_id, contact_email, contact_phone)
    SELECT
      id,
      owner_id::uuid,
      owner_email,
      CASE
        WHEN EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'listings' AND column_name = 'owner_phone'
        ) THEN owner_phone
        ELSE NULL
      END
    FROM public.listings
    WHERE owner_id IS NOT NULL
      AND owner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ON CONFLICT (listing_id) DO NOTHING;
  END IF;
END $$;

ALTER TABLE public.listings
  DROP COLUMN IF EXISTS verification_pin,
  DROP COLUMN IF EXISTS owner_phone,
  DROP COLUMN IF EXISTS owner_email,
  ADD COLUMN IF NOT EXISTS owner_username text,
  ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS moderation_note text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_status_check' AND conrelid = 'public.listings'::regclass
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_status_check
      CHECK (status IN ('available', 'pending', 'claimed', 'transferred', 'removed'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_moderation_status_check' AND conrelid = 'public.listings'::regclass
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_moderation_status_check
      CHECK (moderation_status IN ('approved', 'flagged', 'removed'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_quantity_positive' AND conrelid = 'public.listings'::regclass
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_quantity_positive
      CHECK (quantity IS NULL OR quantity > 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_listings_owner_id ON public.listings (owner_id);
CREATE INDEX IF NOT EXISTS idx_listings_moderation_status ON public.listings (moderation_status);

CREATE TABLE IF NOT EXISTS public.listing_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL UNIQUE REFERENCES public.listings(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  claimer_id uuid NOT NULL,
  pin_code text NOT NULL,
  pin_hash text NOT NULL,
  claim_reason text,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'transferred', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz
);
ALTER TABLE public.listing_claims ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_listing_claims_claimer_id ON public.listing_claims (claimer_id);
CREATE INDEX IF NOT EXISTS idx_listing_claims_owner_id ON public.listing_claims (owner_id);

-- 6. Listing flags enhancements
ALTER TABLE public.listing_flags
  ADD COLUMN IF NOT EXISTS user_id uuid,
  ADD COLUMN IF NOT EXISTS reason text;

ALTER TABLE public.listing_flags
  ALTER COLUMN user_email DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_listing_flags_listing_id ON public.listing_flags (listing_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_listing_flags_listing_user_id
  ON public.listing_flags (listing_id, user_id)
  WHERE user_id IS NOT NULL;

-- 7. Messages: fix read_by column type (text -> text[]), clean duplicate indexes
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'messages'
      AND column_name = 'read_by' AND data_type = 'text'
  ) THEN
    ALTER TABLE public.messages
      ALTER COLUMN read_by TYPE text[]
      USING CASE
        WHEN read_by IS NULL OR btrim(read_by) IN ('', '[]') THEN '{}'::text[]
        ELSE array_remove(string_to_array(translate(btrim(read_by), '[]"', ''), ','), '')
      END;
    ALTER TABLE public.messages ALTER COLUMN read_by SET DEFAULT '{}'::text[];
    ALTER TABLE public.messages ALTER COLUMN read_by SET NOT NULL;
  END IF;
END $$;

DROP INDEX IF EXISTS public.idx_messages_receiver;
CREATE INDEX IF NOT EXISTS idx_messages_listing_created
  ON public.messages (listing_id, created_at ASC);

-- 8. Notifications: add recipient_id UUID + FK index
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS recipient_id uuid;

ALTER TABLE public.notifications
  ALTER COLUMN recipient_email DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_id
  ON public.notifications (recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_listing_id
  ON public.notifications (listing_id);

-- 9. Create clean, single-per-action, (select auth.*) RLS policies

-- 9a. public.profiles (public-safe directory; no PII columns)
CREATE POLICY "profiles_select_public" ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = id
    AND role = 'user'
    AND is_verified = false
    AND transfers_completed = 0
  );

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    (select auth.uid()) = id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  )
  WITH CHECK (
    (select auth.uid()) = id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 9b. public.profile_private (strict owner or admin only)
CREATE POLICY "profile_private_select_own_or_admin" ON public.profile_private
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "profile_private_insert_own" ON public.profile_private
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "profile_private_update_own_or_admin" ON public.profile_private
  FOR UPDATE TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  )
  WITH CHECK (
    (select auth.uid()) = user_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 9c. public.listings (public browse non-removed; writes scoped to owner/admin)
CREATE POLICY "listings_select_visible" ON public.listings
  FOR SELECT TO anon, authenticated
  USING (
    moderation_status <> 'removed'
    OR (select auth.uid())::text = owner_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "listings_insert_owner" ON public.listings
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid())::text = owner_id
    AND status = 'available'
    AND claimer_id IS NULL
    AND flags = 0
    AND moderation_status = 'approved'
  );

CREATE POLICY "listings_update_owner_or_admin" ON public.listings
  FOR UPDATE TO authenticated
  USING (
    (select auth.uid())::text = owner_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  )
  WITH CHECK (
    (select auth.uid())::text = owner_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "listings_delete_owner_or_admin" ON public.listings
  FOR DELETE TO authenticated
  USING (
    (select auth.uid())::text = owner_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 9d. public.listing_contacts (owner, active claimer, or admin ONLY)
CREATE POLICY "listing_contacts_select_participants" ON public.listing_contacts
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = owner_id
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND l.claimer_id = (select auth.uid())::text
    )
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "listing_contacts_insert_owner" ON public.listing_contacts
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = owner_id);

CREATE POLICY "listing_contacts_update_owner" ON public.listing_contacts
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = owner_id)
  WITH CHECK ((select auth.uid()) = owner_id);

CREATE POLICY "listing_contacts_delete_owner_or_admin" ON public.listing_contacts
  FOR DELETE TO authenticated
  USING (
    (select auth.uid()) = owner_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 9e. public.listing_claims (PIN readable ONLY by claimer or admin; NEVER donor)
CREATE POLICY "listing_claims_select_claimer_or_admin" ON public.listing_claims
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = claimer_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 9f. public.listing_flags (authenticated users manage own flags; admins see all)
CREATE POLICY "listing_flags_select_own_or_admin" ON public.listing_flags
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "listing_flags_insert_own" ON public.listing_flags
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "listing_flags_delete_own_or_admin" ON public.listing_flags
  FOR DELETE TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 9g. public.messages (strict participant isolation by UUID)
CREATE POLICY "messages_select_participants" ON public.messages
  FOR SELECT TO authenticated
  USING (
    (select auth.uid())::text = sender_id
    OR (select auth.uid())::text = receiver_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "messages_insert_sender" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid())::text = sender_id
    AND receiver_id IS NOT NULL
    AND sender_id <> receiver_id
    AND length(btrim(message_text)) > 0
    AND length(message_text) <= 2000
  );

CREATE POLICY "messages_update_receiver_read" ON public.messages
  FOR UPDATE TO authenticated
  USING ((select auth.uid())::text = receiver_id)
  WITH CHECK ((select auth.uid())::text = receiver_id);

CREATE POLICY "messages_delete_sender_or_admin" ON public.messages
  FOR DELETE TO authenticated
  USING (
    (select auth.uid())::text = sender_id
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 9h. public.notifications (read/update/delete own; INSERT server-only via Edge Functions/triggers)
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = recipient_id
    OR (recipient_id IS NULL AND recipient_email = ((select auth.jwt()) ->> 'email'))
  );

CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (
    (select auth.uid()) = recipient_id
    OR (recipient_id IS NULL AND recipient_email = ((select auth.jwt()) ->> 'email'))
  )
  WITH CHECK (
    (select auth.uid()) = recipient_id
    OR (recipient_id IS NULL AND recipient_email = ((select auth.jwt()) ->> 'email'))
  );

CREATE POLICY "notifications_delete_own_or_admin" ON public.notifications
  FOR DELETE TO authenticated
  USING (
    (select auth.uid()) = recipient_id
    OR (recipient_id IS NULL AND recipient_email = ((select auth.jwt()) ->> 'email'))
    OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 10. Internal triggers (private schema, zero public RPC exposure)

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
    id, username, org_name, account_type, region, avatar_url, role
  ) VALUES (
    NEW.id,
    v_username,
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'org_name', '')), ''),
    v_account_type,
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'region', '')), ''),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', ''),
    v_role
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

CREATE OR REPLACE FUNCTION private.guard_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_admin boolean;
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  v_is_admin := COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
  IF NOT v_is_admin THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Cannot modify role';
    END IF;
    IF NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
      RAISE EXCEPTION 'Cannot modify verification status';
    END IF;
    IF NEW.transfers_completed IS DISTINCT FROM OLD.transfers_completed THEN
      RAISE EXCEPTION 'Cannot modify transfers_completed directly';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.guard_profile_privileged_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_profile_privileged_fields ON public.profiles;
CREATE TRIGGER trg_guard_profile_privileged_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.guard_profile_privileged_fields();

CREATE OR REPLACE FUNCTION private.guard_listing_transitions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_admin boolean;
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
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

DROP TRIGGER IF EXISTS trg_guard_listing_transitions ON public.listings;
CREATE TRIGGER trg_guard_listing_transitions
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION private.guard_listing_transitions();

CREATE OR REPLACE FUNCTION private.guard_message_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.message_text IS DISTINCT FROM OLD.message_text
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.receiver_id IS DISTINCT FROM OLD.receiver_id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id THEN
    RAISE EXCEPTION 'Messages are immutable; only read receipts may be updated';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.guard_message_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_message_update ON public.messages;
CREATE TRIGGER trg_guard_message_update
  BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION private.guard_message_update();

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

  UPDATE public.listings
  SET
    flags = v_count,
    moderation_status = CASE
      WHEN v_count >= 3 AND moderation_status = 'approved' THEN 'flagged'
      ELSE moderation_status
    END,
    updated_at = now()
  WHERE id = v_listing_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;
REVOKE ALL ON FUNCTION private.sync_listing_flags_count() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_listing_flags_count ON public.listing_flags;
CREATE TRIGGER trg_sync_listing_flags_count
  AFTER INSERT OR DELETE ON public.listing_flags
  FOR EACH ROW EXECUTE FUNCTION private.sync_listing_flags_count();

-- 11. Enable Supabase Realtime on messages & notifications
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;

-- 12. Lock down Storage buckets & user-scoped policies
UPDATE storage.buckets
SET
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'listing-photos';

UPDATE storage.buckets
SET
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'profile-photos';

DROP POLICY IF EXISTS "Allow public uploads" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload profile photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow public reads" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view profile photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own photo" ON storage.objects;
DROP POLICY IF EXISTS "eqovely_storage_public_read" ON storage.objects;
DROP POLICY IF EXISTS "eqovely_storage_auth_insert" ON storage.objects;
DROP POLICY IF EXISTS "eqovely_storage_auth_update" ON storage.objects;
DROP POLICY IF EXISTS "eqovely_storage_auth_delete" ON storage.objects;

CREATE POLICY "eqovely_storage_public_read" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id IN ('listing-photos', 'profile-photos'));

CREATE POLICY "eqovely_storage_auth_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('listing-photos', 'profile-photos')
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

CREATE POLICY "eqovely_storage_auth_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('listing-photos', 'profile-photos')
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  )
  WITH CHECK (
    bucket_id IN ('listing-photos', 'profile-photos')
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

CREATE POLICY "eqovely_storage_auth_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('listing-photos', 'profile-photos')
    AND (
      (storage.foldername(name))[1] = (select auth.uid())::text
      OR ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
    )
  );
