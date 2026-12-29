-- Eqovely v3: Low-Liability Safe Categories, Condition/Pickup Logistics, Bookmarks, and Founder Auto-Admin

-- 1. Enforce low-liability safe categories on public.listings
--    Removes Medical Supplies, Food & Beverage, and Pets at the database layer.
UPDATE public.listings
SET category = 'Other'
WHERE category IS NULL
   OR category NOT IN (
     'Technology',
     'Furniture',
     'Office Supplies',
     'Educational Materials',
     'Books & Media',
     'Clothing & Textiles',
     'Tools & Hardware',
     'Other'
   );

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS condition text NOT NULL DEFAULT 'Good',
  ADD COLUMN IF NOT EXISTS pickup_method text NOT NULL DEFAULT 'Local Pickup';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_category_safe_check' AND conrelid = 'public.listings'::regclass
  ) THEN
    ALTER TABLE public.listings DROP CONSTRAINT listings_category_safe_check;
  END IF;

  ALTER TABLE public.listings
    ADD CONSTRAINT listings_category_safe_check
    CHECK (category IN (
      'Technology',
      'Furniture',
      'Office Supplies',
      'Educational Materials',
      'Books & Media',
      'Clothing & Textiles',
      'Tools & Hardware',
      'Other'
    ));

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_condition_check' AND conrelid = 'public.listings'::regclass
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_condition_check
      CHECK (condition IN ('New / Sealed', 'Like New', 'Good', 'Fair / Functional'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_pickup_method_check' AND conrelid = 'public.listings'::regclass
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_pickup_method_check
      CHECK (pickup_method IN ('Local Pickup', 'Local Delivery', 'Shipping Available'));
  END IF;
END $$;

-- 2. Saved / Bookmarked listings table with strict user-owned RLS
CREATE TABLE IF NOT EXISTS public.saved_listings (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);

ALTER TABLE public.saved_listings ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_saved_listings_listing_id
  ON public.saved_listings (listing_id);

REVOKE ALL ON TABLE public.saved_listings FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON TABLE public.saved_listings TO authenticated;

DROP POLICY IF EXISTS "saved_listings_select_own" ON public.saved_listings;
CREATE POLICY "saved_listings_select_own" ON public.saved_listings
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "saved_listings_insert_own" ON public.saved_listings;
CREATE POLICY "saved_listings_insert_own" ON public.saved_listings
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "saved_listings_delete_own" ON public.saved_listings;
CREATE POLICY "saved_listings_delete_own" ON public.saved_listings
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- 3. Allow internal SECURITY DEFINER trigger bypass for founder profile role sync
CREATE OR REPLACE FUNCTION private.guard_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_admin boolean;
BEGIN
  IF current_setting('role', true) = 'service_role'
     OR current_setting('app.bypass_profile_guard', true) = 'on' THEN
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

-- 4. Automatically grant verified founder email admin privileges upon email confirmation
CREATE OR REPLACE FUNCTION private.promote_founder_admin_before()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF lower(COALESCE(NEW.email, '')) = 'younus.abdulkadir09@gmail.com'
     AND NEW.email_confirmed_at IS NOT NULL
     AND COALESCE(NEW.raw_app_meta_data ->> 'role', '') <> 'admin'
  THEN
    NEW.raw_app_meta_data := COALESCE(NEW.raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.promote_founder_admin_before() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_promote_founder_before ON auth.users;
CREATE TRIGGER on_auth_user_promote_founder_before
  BEFORE INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.promote_founder_admin_before();

CREATE OR REPLACE FUNCTION private.sync_founder_profile_after()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF lower(COALESCE(NEW.email, '')) = 'younus.abdulkadir09@gmail.com'
     AND NEW.email_confirmed_at IS NOT NULL
     AND (TG_OP = 'INSERT' OR OLD.email_confirmed_at IS NULL)
  THEN
    PERFORM set_config('app.bypass_profile_guard', 'on', true);
    UPDATE public.profiles
    SET role = 'admin', is_verified = true
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.sync_founder_profile_after() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_sync_founder_after ON auth.users;
CREATE TRIGGER on_auth_user_sync_founder_after
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.sync_founder_profile_after();
