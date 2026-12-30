-- Eqovely Migration 8: Email-Only Listing Contact (Zero Phone Numbers on Listings)
-- Removes contact_phone from public.listing_contacts (phone stays strictly private in profile_private)
-- and allows authenticated members to view the donor's contact_email when inspecting a listing.

ALTER TABLE public.listing_contacts
  DROP COLUMN IF EXISTS contact_phone;

DROP POLICY IF EXISTS listing_contacts_select_participants ON public.listing_contacts;
DROP POLICY IF EXISTS listing_contacts_select_authenticated ON public.listing_contacts;

CREATE POLICY listing_contacts_select_authenticated
  ON public.listing_contacts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.listings l
      WHERE l.id = listing_contacts.listing_id
        AND (
          l.moderation_status <> 'removed'
          OR l.owner_id = (SELECT auth.uid())::text
          OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
        )
    )
  );

-- Backfill listing_contacts.contact_email for any existing listings missing a contact row
INSERT INTO public.listing_contacts (listing_id, owner_id, contact_email)
SELECT l.id, l.owner_id::uuid, pp.email
FROM public.listings l
JOIN public.profile_private pp ON pp.user_id::text = l.owner_id
LEFT JOIN public.listing_contacts lc ON lc.listing_id = l.id
WHERE lc.listing_id IS NULL
  AND pp.email IS NOT NULL
  AND l.owner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
ON CONFLICT (listing_id) DO NOTHING;

ANALYZE public.listing_contacts;
