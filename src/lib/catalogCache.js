// Shared stale-while-revalidate marketplace cache so tab switches feel instant
// while mutations from any view (Post, My Listings, Claimed, Admin, Sign Out) invalidate cleanly.

export const catalogCache = new Map();

export function invalidateCatalogCache(key) {
  if (key) {
    catalogCache.delete(key);
  } else {
    catalogCache.clear();
  }
}
