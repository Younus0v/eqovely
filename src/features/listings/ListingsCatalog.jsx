import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ListingCard from './ListingCard';
import ListingDetailModal from './ListingDetailModal';
import { RecipientPinModal } from './TransferModals';
import { EmptyState, SkeletonCard } from '../../components/FeedbackUI';
import {
  IconBookmark,
  IconGlobe,
  IconLoader,
  IconSearch,
  IconX,
} from '../../components/Icons';
import { CATEGORIES, PICKUP_METHODS, REGIONS } from '../../lib/constants';
import {
  claimListing,
  fetchListings,
  fetchMyFlaggedIds,
  fetchMyLikedIds,
  fetchSavedListingIds,
  toggleListingLike,
  toggleSavedListing,
} from '../../lib/api';
import { trackEvent } from '../../lib/analytics';
import { useToast } from '../../contexts/ToastContext';

export default function ListingsCatalog({
  user,
  isDonor,
  refreshTrigger,
  deepLinkListingId,
  onClearDeepLink,
  onOpenChat,
  onListingsLoaded,
  onRefresh,
  onPostItem,
}) {
  const [listings, setListings] = useState([]);
  const [flaggedIds, setFlaggedIds] = useState(() => new Set());
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [likedIds, setLikedIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(9);
  const [catFilter, setCatFilter] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [pickupFilter, setPickupFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [locationInput, setLocationInput] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedListingId, setSelectedListingId] = useState(null);
  const [pinModalData, setPinModalData] = useState(null);

  const searchTimer = useRef(null);
  const locTimer = useRef(null);
  const showToast = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, myFlags, mySaved, myLiked] = await Promise.all([
        fetchListings(),
        user ? fetchMyFlaggedIds(user.id) : Promise.resolve(new Set()),
        user ? fetchSavedListingIds(user.id) : Promise.resolve(new Set()),
        user ? fetchMyLikedIds(user.id) : Promise.resolve(new Set()),
      ]);
      setListings(rows);
      setFlaggedIds(myFlags);
      setSavedIds(mySaved);
      setLikedIds(myLiked);
      onListingsLoaded?.(rows);
    } catch (err) {
      setError(err.message || 'Unable to load listings.');
    } finally {
      setLoading(false);
    }
  }, [user, onListingsLoaded]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTrigger]);

  useEffect(() => {
    if (!deepLinkListingId || listings.length === 0) return;
    const target = listings.find((l) => String(l.id) === String(deepLinkListingId));
    if (target) {
      setSelectedListingId(target.id);
      onClearDeepLink?.();
    }
  }, [deepLinkListingId, listings, onClearDeepLink]);

  useEffect(() => {
    setVisibleCount(9);
  }, [catFilter, savedOnly, regionFilter, pickupFilter, sortBy, locationQuery, searchQuery]);

  const handleClaimRequest = useCallback(
    async (listing) => {
      try {
        const res = await claimListing(listing.id);
        trackEvent('listing_claimed', { category: listing.category || 'Other' });
        setListings((prev) =>
          prev.map((l) =>
            l.id === listing.id ? { ...l, status: 'pending', claimer_id: user?.id } : l
          )
        );
        setPinModalData({ pin: res.pin, listing });
        showToast('Item claimed! Share your 6-digit PIN at pickup.', 'success');
        onRefresh?.();
      } catch (err) {
        showToast(err.message || 'Could not claim this listing.', 'error');
      }
    },
    [user?.id, showToast, onRefresh]
  );

  const handleToggleSave = useCallback(
    async (listingId) => {
      if (!user?.id) return;
      const wasSaved = savedIds.has(listingId);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(listingId);
        else next.add(listingId);
        return next;
      });
      try {
        const nowSaved = await toggleSavedListing(listingId, user.id, wasSaved);
        if (nowSaved) trackEvent('listing_bookmarked');
        showToast(nowSaved ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'info');
      } catch (err) {
        // Roll back optimistic state on error
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        showToast(err.message || 'Could not update bookmark.', 'error');
      }
    },
    [user?.id, savedIds, showToast]
  );

  const handleToggleLike = useCallback(
    async (listingId) => {
      if (!user?.id) return;
      const wasLiked = likedIds.has(listingId);
      const delta = wasLiked ? -1 : 1;

      setLikedIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.delete(listingId);
        else next.add(listingId);
        return next;
      });
      setListings((prev) =>
        prev.map((l) =>
          l.id === listingId
            ? { ...l, likes_count: Math.max(0, (l.likes_count || 0) + delta) }
            : l
        )
      );

      try {
        const nowLiked = await toggleListingLike(listingId, user.id, wasLiked);
        if (nowLiked) trackEvent('listing_liked');
      } catch (err) {
        // Roll back optimistic state on error
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (wasLiked) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        setListings((prev) =>
          prev.map((l) =>
            l.id === listingId
              ? { ...l, likes_count: Math.max(0, (l.likes_count || 0) - delta) }
              : l
          )
        );
        showToast(err.message || 'Could not update like.', 'error');
      }
    },
    [user?.id, likedIds, showToast]
  );

  const activeListings = useMemo(
    () => listings.filter((l) => l.status !== 'transferred'),
    [listings]
  );

  const filtered = useMemo(() => {
    let f = activeListings;
    if (savedOnly) {
      f = f.filter((l) => savedIds.has(l.id));
    }
    if (catFilter !== 'All') {
      f = f.filter((l) => l.category === catFilter);
    }
    if (pickupFilter !== 'All') {
      f = f.filter((l) => (l.pickup_method || 'Local Pickup') === pickupFilter);
    }
    if (regionFilter !== 'All Regions') {
      const rLower = regionFilter.toLowerCase();
      f = f.filter(
        (l) =>
          (l.region_country || '') === regionFilter ||
          (l.owner_region || '') === regionFilter ||
          (l.location || '').toLowerCase().includes(rLower)
      );
    }
    if (locationQuery.trim()) {
      const lq = locationQuery.toLowerCase();
      f = f.filter(
        (l) =>
          (l.location || '').toLowerCase().includes(lq) ||
          (l.country || '').toLowerCase().includes(lq)
      );
    }
    if (searchQuery.trim()) {
      const sq = searchQuery.toLowerCase();
      f = f.filter(
        (l) =>
          (l.title || '').toLowerCase().includes(sq) ||
          (l.description || '').toLowerCase().includes(sq) ||
          (l.organization || l.owner_org_name || '').toLowerCase().includes(sq)
      );
    }
    if (sortBy === 'liked') {
      return [...f].sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
    }
    if (sortBy === 'quantity') {
      return [...f].sort((a, b) => (b.quantity || 0) - (a.quantity || 0));
    }
    if (sortBy === 'trusted') {
      return [...f].sort(
        (a, b) => (b.owner_transfers_completed || 0) - (a.owner_transfers_completed || 0)
      );
    }
    return f;
  }, [
    activeListings,
    savedOnly,
    savedIds,
    catFilter,
    pickupFilter,
    regionFilter,
    locationQuery,
    searchQuery,
    sortBy,
  ]);

  const categoryCounts = useMemo(() => {
    const counts = { All: 0 };
    for (const l of activeListings) {
      if (l.status === 'available') {
        counts.All += 1;
        counts[l.category] = (counts[l.category] || 0) + 1;
      }
    }
    return counts;
  }, [activeListings]);

  const hasActiveFilters =
    savedOnly ||
    catFilter !== 'All' ||
    pickupFilter !== 'All' ||
    regionFilter !== 'All Regions' ||
    Boolean(locationQuery) ||
    Boolean(searchQuery);

  const clearFilters = () => {
    setSavedOnly(false);
    setCatFilter('All');
    setPickupFilter('All');
    setRegionFilter('All Regions');
    setLocationInput('');
    setLocationQuery('');
    setSearchInput('');
    setSearchQuery('');
  };

  const paginated = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  return (
    <div>
      {/* Marketplace header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-[22px] font-bold text-[#10201B]">
            Browse Surplus
          </h1>
          <p className="text-[13px] text-[#465B54] mt-0.5">
            Filter available equipment, furniture, books, and supplies by category, region, or pickup method.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="text-[12.5px] font-semibold text-[#0B4F3F] hover:bg-[#EBF3F0] bg-white border border-[#DCE3DF] px-3.5 py-2 rounded-lg flex items-center gap-1.5"
        >
          {loading && <IconLoader />} Refresh
        </button>
      </div>

      {/* Search & filters */}
      <search aria-label="Filter surplus listings" className="space-y-3 mb-6">
        <div className="relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#596470]">
            <IconSearch />
          </div>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              const v = e.target.value;
              setSearchInput(v);
              clearTimeout(searchTimer.current);
              searchTimer.current = setTimeout(() => setSearchQuery(v), 250);
            }}
            placeholder="Search by title, description, or organization…"
            aria-label="Search listings"
            autoCorrect="off"
            spellCheck={false}
            className="w-full pl-10 pr-10 py-2.5 text-[14px] bg-white border border-[#DCE3DF] focus:border-[#0B4F3F] rounded-xl focus:outline-none text-[#10201B]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchQuery('');
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#596470] hover:text-[#141619] p-1"
            >
              <IconX />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            aria-pressed={savedOnly}
            className={`text-[12px] font-semibold px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              savedOnly
                ? 'bg-[#F59E0B] text-[#10201B] border-[#F59E0B]'
                : 'bg-white text-[#10201B] border-[#DCE3DF] hover:border-[#0B4F3F]'
            }`}
          >
            <IconBookmark filled={savedOnly} className="w-3 h-3" />
            Saved ({savedIds.size})
          </button>

          {['All', ...CATEGORIES].map((cat) => {
            const count = categoryCounts[cat] || 0;
            const active = catFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`text-[12px] font-medium px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#0B4F3F] text-white border-[#0B4F3F]'
                    : 'bg-white text-[#465B54] border-[#DCE3DF] hover:border-[#0B4F3F] hover:text-[#0B4F3F]'
                }`}
              >
                {cat}
                {count > 0 && (
                  <span
                    className={`font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#EDF2EF] text-[#465B54]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            aria-label="Filter by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="text-[12.5px] font-medium border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3 py-2 bg-white text-[#141619]"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by pickup method"
            value={pickupFilter}
            onChange={(e) => setPickupFilter(e.target.value)}
            className="text-[12.5px] font-medium border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3 py-2 bg-white text-[#141619]"
          >
            <option value="All">All pickup methods</option>
            {PICKUP_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>

          <input
            aria-label="Filter by city or country"
            type="search"
            value={locationInput}
            onChange={(e) => {
              const v = e.target.value;
              setLocationInput(v);
              clearTimeout(locTimer.current);
              locTimer.current = setTimeout(() => setLocationQuery(v), 250);
            }}
            placeholder="City or country…"
            className="text-[12.5px] border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3 py-2 bg-white text-[#141619]"
          />

          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="text-[12.5px] font-medium border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3 py-2 bg-white text-[#141619]"
          >
            <option value="newest">Sort: Newest first</option>
            <option value="liked">Sort: Most liked</option>
            <option value="quantity">Sort: Highest quantity</option>
            <option value="trusted">Sort: Most verified donors</option>
          </select>
        </div>
      </search>

      {/* Results grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="bg-white border border-red-200 rounded-xl p-10 text-center">
          <p className="text-red-700 text-[14px] font-medium mb-3">{error}</p>
          <button type="button" onClick={loadData} className="text-[#141619] text-[13px] font-semibold underline">
            Try again
          </button>
        </div>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<IconGlobe className="w-7 h-7" />}
          title={
            savedOnly
              ? 'No saved listings yet'
              : searchQuery
              ? `No results for "${searchQuery}"`
              : 'No matching listings'
          }
          body={
            savedOnly
              ? 'Click the bookmark icon on any listing to save it here for quick access.'
              : hasActiveFilters
              ? 'Try clearing or broadening your search filters.'
              : isDonor
              ? 'Publish the first surplus lot for schools or community recipients.'
              : 'Check back soon as donors add new surplus items.'
          }
          action={hasActiveFilters ? 'Clear Filters' : isDonor ? 'Post an Item' : null}
          onAction={() => {
            if (hasActiveFilters) clearFilters();
            else onPostItem?.();
          }}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginated.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                user={user}
                isFlaggedByMe={flaggedIds.has(listing.id)}
                isSavedByMe={savedIds.has(listing.id)}
                isLikedByMe={likedIds.has(listing.id)}
                onToggleSave={handleToggleSave}
                onToggleLike={handleToggleLike}
                onClaimRequest={handleClaimRequest}
                onDelete={(id) => setListings((p) => p.filter((x) => x.id !== id))}
                onTransferred={(id) => {
                  setListings((p) =>
                    p.map((x) => (x.id === id ? { ...x, status: 'transferred' } : x))
                  );
                  onRefresh?.();
                }}
                onUpdate={(updated) =>
                  setListings((p) => p.map((x) => (x.id === updated.id ? updated : x)))
                }
                onFlagChange={(id, flagged) =>
                  setFlaggedIds((prev) => {
                    const next = new Set(prev);
                    if (flagged) next.add(id);
                    else next.delete(id);
                    return next;
                  })
                }
                onOpenChat={onOpenChat}
                onCardClick={() => setSelectedListingId(listing.id)}
                onToast={showToast}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center mt-8">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 9)}
                className="bg-white border border-[#DDE2E7] hover:border-[#141619] text-[#141619] font-semibold px-7 py-2.5 rounded-lg transition-colors text-[13.5px]"
              >
                Load more ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {selectedListingId && (() => {
        const activeDetail = listings.find((l) => l.id === selectedListingId);
        if (!activeDetail) return null;
        return (
          <ListingDetailModal
            listing={activeDetail}
            user={user}
            isSavedByMe={savedIds.has(activeDetail.id)}
            isLikedByMe={likedIds.has(activeDetail.id)}
            onToggleSave={handleToggleSave}
            onToggleLike={handleToggleLike}
            onClose={() => setSelectedListingId(null)}
            onClaimRequest={handleClaimRequest}
            onOpenChat={onOpenChat}
            onToast={showToast}
          />
        );
      })()}

      {pinModalData && (
        <RecipientPinModal
          pin={pinModalData.pin}
          listing={pinModalData.listing}
          onClose={() => setPinModalData(null)}
        />
      )}
    </div>
  );
}
