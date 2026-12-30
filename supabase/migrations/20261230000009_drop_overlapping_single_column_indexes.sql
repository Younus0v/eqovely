-- Eqovely Migration 9: Drop 5 redundant single-column indexes subsumed by composite indexes
-- Reduces write overhead on listings and messages while keeping all read paths indexed.

DROP INDEX IF EXISTS public.idx_listings_status;
DROP INDEX IF EXISTS public.idx_listings_moderation_status;
DROP INDEX IF EXISTS public.idx_messages_receiver_id;
DROP INDEX IF EXISTS public.idx_messages_sender;
DROP INDEX IF EXISTS public.idx_messages_created_at;

ANALYZE public.listings;
ANALYZE public.messages;
