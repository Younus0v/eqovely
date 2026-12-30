-- Eqovely Migration 12: Strictly Private Listing Contact Emails (Chat-Only Listings)
-- Restricts listing_contacts SELECT strictly to the listing owner or an admin so
-- donor personal emails can never be scraped or viewed by other users on listings.

DROP POLICY IF EXISTS listing_contacts_select_authenticated ON public.listing_contacts;
DROP POLICY IF EXISTS listing_contacts_select_owner_claimer_or_admin ON public.listing_contacts;
DROP POLICY IF EXISTS listing_contacts_select_owner_or_admin ON public.listing_contacts;

CREATE POLICY listing_contacts_select_owner_or_admin
  ON public.listing_contacts
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = owner_id
    OR (((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  );
