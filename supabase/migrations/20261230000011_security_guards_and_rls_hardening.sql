-- Eqovely Migration 11: Security Guards & RLS Hardening
-- 1. Enforce owner_transfers_completed on listings INSERT and guard it on UPDATE so non-admins cannot spoof Trusted badges.
-- 2. Tighten listing_contacts INSERT/UPDATE RLS to verify the caller actually owns the referenced listing.
-- 3. Harden message UPDATE immutability trigger so only read_by can change.
-- 4. Require pg_trigger_depth() > 1 for profile guard bypass defense-in-depth.

CREATE OR REPLACE FUNCTION private.guard_listing_transitions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_role text := COALESCE(current_setting('role', true), '');
  v_is_admin boolean;
  v_actual_transfers integer;
BEGIN
  IF v_role = 'service_role'
     OR (session_user IN ('postgres', 'supabase_admin') AND v_role NOT IN ('anon', 'authenticated'))
     OR (pg_trigger_depth() > 1 AND current_setting('app.bypass_listing_guard', true) = 'on')
  THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  v_is_admin := COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);

  IF TG_OP = 'INSERT' THEN
    IF NOT v_is_admin THEN
      SELECT COALESCE(p.transfers_completed, 0)
      INTO v_actual_transfers
      FROM public.profiles p
      WHERE p.id::text = NEW.owner_id;

      NEW.owner_transfers_completed := COALESCE(v_actual_transfers, 0);
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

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
    IF NEW.owner_transfers_completed IS DISTINCT FROM OLD.owner_transfers_completed THEN
      RAISE EXCEPTION 'Cannot modify owner_transfers_completed directly';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_guard_listing_transitions ON public.listings;
CREATE TRIGGER trg_guard_listing_transitions
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_listing_transitions();

-- Tighten listing_contacts INSERT / UPDATE policies to verify listing ownership
DROP POLICY IF EXISTS listing_contacts_insert_owner ON public.listing_contacts;
CREATE POLICY listing_contacts_insert_owner
  ON public.listing_contacts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = owner_id
    AND EXISTS (
      SELECT 1
      FROM public.listings l
      WHERE l.id = listing_id
        AND l.owner_id = ((SELECT auth.uid()))::text
    )
  );

DROP POLICY IF EXISTS listing_contacts_update_owner ON public.listing_contacts;
CREATE POLICY listing_contacts_update_owner
  ON public.listing_contacts
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = owner_id
    AND EXISTS (
      SELECT 1
      FROM public.listings l
      WHERE l.id = listing_id
        AND l.owner_id = ((SELECT auth.uid()))::text
    )
  )
  WITH CHECK (
    (SELECT auth.uid()) = owner_id
    AND EXISTS (
      SELECT 1
      FROM public.listings l
      WHERE l.id = listing_id
        AND l.owner_id = ((SELECT auth.uid()))::text
    )
  );

-- Harden messages UPDATE immutability so ONLY read_by may change
CREATE OR REPLACE FUNCTION private.guard_message_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.message_text IS DISTINCT FROM OLD.message_text
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.receiver_id IS DISTINCT FROM OLD.receiver_id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.sender_name IS DISTINCT FROM OLD.sender_name
     OR NEW.sender_org IS DISTINCT FROM OLD.sender_org
     OR NEW.sender_email IS DISTINCT FROM OLD.sender_email
     OR NEW.sender_avatar_url IS DISTINCT FROM OLD.sender_avatar_url THEN
    RAISE EXCEPTION 'Messages are immutable; only read receipts may be updated';
  END IF;
  RETURN NEW;
END;
$function$;

-- Defense-in-depth for profile guard bypass
CREATE OR REPLACE FUNCTION private.guard_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_role text := COALESCE(current_setting('role', true), '');
  v_is_admin boolean;
BEGIN
  IF v_role = 'service_role'
     OR (session_user IN ('postgres', 'supabase_admin') AND v_role NOT IN ('anon', 'authenticated'))
     OR (pg_trigger_depth() > 1 AND current_setting('app.bypass_profile_guard', true) = 'on') THEN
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
$function$;
