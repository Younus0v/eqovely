-- ============================================================================
-- Eqovely v3.4: Fix Missing service_role & authenticated Table Grants + Clean Item Conditions
-- ============================================================================
-- Root cause fixed:
--   service_role was missing SELECT/INSERT/UPDATE/DELETE grants across public tables
--   (causing transfer-handshake to receive 403 -> "Listing not found" on claim),
--   and authenticated was missing grants on listing_claims, listing_flags,
--   listing_contacts, profile_private, profiles (UPDATE), and notifications (DELETE).
-- Also simplifies item conditions to plain, honest marketplace grades:
--   New, Good, Fair, Bad (replacing confusing "Like New" / "Fair / Functional").
-- ============================================================================

-- 1. Restore full table & sequence privileges for service_role (Edge Functions / server logic)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

-- 2. Enforce exact least-privilege grants for anon (public catalog + public profile directory ONLY)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT ON TABLE public.listings TO anon;
GRANT SELECT ON TABLE public.profiles TO anon;

-- 3. Enforce exact least-privilege grants for authenticated (matching strict RLS policies)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE         ON TABLE public.profiles         TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON TABLE public.profile_private  TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.listings         TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.listing_contacts TO authenticated;
GRANT SELECT                         ON TABLE public.listing_claims   TO authenticated;
GRANT SELECT, INSERT, DELETE         ON TABLE public.listing_flags    TO authenticated;
GRANT SELECT, INSERT, DELETE         ON TABLE public.listing_likes    TO authenticated;
GRANT SELECT, INSERT, DELETE         ON TABLE public.saved_listings   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.messages         TO authenticated;
GRANT SELECT, UPDATE, DELETE         ON TABLE public.notifications    TO authenticated;

-- 4. Simplify item conditions to clear, honest real-marketplace grades: New, Good, Fair, Bad
ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_condition_check;

UPDATE public.listings
SET condition = CASE
  WHEN condition IN ('New / Sealed', 'New') THEN 'New'
  WHEN condition IN ('Like New', 'Good') THEN 'Good'
  WHEN condition IN ('Fair / Functional', 'Fair') THEN 'Fair'
  WHEN condition IN ('Bad', 'Poor', 'Needs Repair') THEN 'Bad'
  ELSE 'Good'
END;

ALTER TABLE public.listings
  ADD CONSTRAINT listings_condition_check
  CHECK (condition IN ('New', 'Good', 'Fair', 'Bad'));
