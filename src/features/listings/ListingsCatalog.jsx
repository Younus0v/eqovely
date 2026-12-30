import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ListingCard from './ListingCard';
import ListingDetailModal from './ListingDetailModal';
import { RecipientPinModal } from './TransferModals';
import { EmptyState, SkeletonCard } from '../../components/FeedbackUI';
import {
  CategoryIcon,
  IconBookmark,
  IconGlobe,
  IconGrid,
  IconHeart,
  IconList,
  IconLoader,
  IconSearch,
  IconX,
} from '../../components/Icons';
import {
  CATEGORIES,
  ITEM_CONDITIONS,
  PICKUP_METHODS,
  REGIONS,
  inferRegionFromCountry,
} from '../../lib/constants';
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
  const [visibleCount, setVisibleCount] = useState(12);

  // Filters & view state
  const [quickTab, setQuickTab] = useState('all'); // all | available | saved | liked
  const [catFilter, setCatFilter] = useState('All');
  const [conditionFilter, setConditionFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [pickupFilter, setPickupFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid'); // grid | list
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
    setVisibleCount(12);
  }, [quickTab, catFilter, conditionFilter, regionFilter, pickupFilter, sortBy, locationQuery, searchQuery]);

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
    if (quickTab === 'available') {
      f = f.filter((l) => l.status === 'available');
    } else if (quickTab === 'saved') {
      f = f.filter((l) => savedIds.has(l.id));
    } else if (quickTab === 'liked') {
      f = f.filter((l) => likedIds.has(l.id));
    }
    if (catFilter !== 'All') {
      f = f.filter((l) => l.category === catFilter);
    }
    if (conditionFilter !== 'All') {
      f = f.filter((l) => (l.condition || 'Good') === conditionFilter);
    }
    if (pickupFilter !== 'All') {
      f = f.filter((l) => (l.pickup_method || 'Local Pickup') === pickupFilter);
    }
    if (regionFilter !== 'All Regions') {
      const rLower = regionFilter.toLowerCase();
      f = f.filter((l) => {
        const inferred = inferRegionFromCountry(l.country);
        return (
          (l.region_country || '') === regionFilter ||
          (l.owner_region || '') === regionFilter ||
          inferred === regionFilter ||
          (l.location || '').toLowerCase().includes(rLower) ||
          (l.country || '').toLowerCase().includes(rLower)
        );
      });
    }
    if (locationQuery.trim()) {
      const lq = locationQuery.trim().toLowerCase();
      f = f.filter(
        (l) =>
          (l.location || '').toLowerCase().includes(lq) ||
          (l.country || '').toLowerCase().includes(lq) ||
          (l.region_country || '').toLowerCase().includes(lq)
      );
    }
    if (searchQuery.trim()) {
      const sq = searchQuery.trim().toLowerCase();
      f = f.filter(
        (l) =>
          (l.title || '').toLowerCase().includes(sq) ||
          (l.description || '').toLowerCase().includes(sq) ||
          (l.category || '').toLowerCase().includes(sq) ||
          (l.location || '').toLowerCase().includes(sq) ||
          (l.country || '').toLowerCase().includes(sq) ||
          (l.organization || l.owner_org_name || l.owner_username || '').toLowerCase().includes(sq)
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
    quickTab,
    savedIds,
    likedIds,
    catFilter,
    conditionFilter,
    pickupFilter,
    regionFilter,
    locationQuery,
    searchQuery,
    sortBy,
  ]);

  const categoryCounts = useMemo(() => {
    const counts = { All: activeListings.length };
    for (const l of activeListings) {
      if (l.category) counts[l.category] = (counts[l.category] || 0) + 1;
    }
    return counts;
  }, [activeListings]);

  const availableCount = useMemo(
    () => activeListings.filter((l) => l.status === 'available').length,
    [activeListings]
  );

  const activeChips = useMemo(() => {
    const chips = [];
    if (quickTab !== 'all') {
      chips.push({
        key: 'quickTab',
        label: quickTab === 'available' ? 'Available only' : quickTab === 'saved' ? 'Saved' : 'Liked',
        clear: () => setQuickTab('all'),
      });
    }
    if (catFilter !== 'All') chips.push({ key: 'cat', label: catFilter, clear: () => setCatFilter('All') });
    if (conditionFilter !== 'All') chips.push({ key: 'cond', label: `Condition: ${conditionFilter}`, clear: () => setConditionFilter('All') });
    if (regionFilter !== 'All Regions') chips.push({ key: 'reg', label: regionFilter, clear: () => setRegionFilter('All Regions') });
    if (pickupFilter !== 'All') chips.push({ key: 'pick', label: pickupFilter, clear: () => setPickupFilter('All') });
    if (locationQuery.trim()) {
      chips.push({
        key: 'loc',
        label: `Location: ${locationQuery.trim()}`,
        clear: () => {
          setLocationInput('');
          setLocationQuery('');
        },
      });
    }
    if (searchQuery.trim()) {
      chips.push({
        key: 'q',
        label: `"${searchQuery.trim()}"`,
        clear: () => {
          setSearchInput('');
          setSearchQuery('');
        },
      });
    }
    return chips;
  }, [quickTab, catFilter, conditionFilter, regionFilter, pickupFilter, locationQuery, searchQuery]);

  const clearFilters = () => {
    setQuickTab('all');
    setCatFilter('All');
    setConditionFilter('All');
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
      {/* Top marketplace header + quick tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-[20px] font-bold text-[#111827]">
            Marketplace
          </h1>
          <p className="text-[12.5px] text-[#6B7280]">
            {loading
              ? 'Loading items…'
              : `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'} shown · ${availableCount} available now`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-white border border-[#E5E7EB] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-[#111827] text-white' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <IconGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'list' ? 'bg-[#111827] text-white' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <IconList className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="h-8 text-[12px] font-semibold text-[#374151] hover:bg-[#F3F4F6] bg-white border border-[#E5E7EB] px-3 rounded-lg flex items-center gap-1.5"
          >
            {loading && <IconLoader className="w-3.5 h-3.5" />} Refresh
          </button>
        </div>
      </div>

      {/* Search & filter controls */}
      <search aria-label="Filter surplus listings" className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 mb-5 space-y-3">
        {/* Search row + quick views */}
        <div className="flex flex-col lg:flex-row gap-2.5">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
              <IconSearch className="w-4 h-4" />
            </span>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                const v = e.target.value;
                setSearchInput(v);
                clearTimeout(searchTimer.current);
                searchTimer.current = setTimeout(() => setSearchQuery(v), 200);
              }}
              placeholder="Search items, categories, cities, or donors…"
              aria-label="Search listings"
              autoCorrect="off"
              spellCheck={false}
              className="w-full h-9 pl-9 pr-9 text-[13px] bg-[#F7F8F9] focus:bg-white border border-[#E5E7EB] focus:border-[#2563EB] rounded-lg focus:outline-none text-[#111827]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] p-0.5"
              >
                <IconX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'all', label: `All (${activeListings.length})` },
              { id: 'available', label: `Available (${availableCount})` },
              { id: 'saved', label: `Saved (${savedIds.size})`, icon: <IconBookmark filled={quickTab === 'saved'} className="w-3 h-3" /> },
              { id: 'liked', label: `Liked (${likedIds.size})`, icon: <IconHeart filled={quickTab === 'liked'} className="w-3 h-3" /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setQuickTab(t.id)}
                aria-pressed={quickTab === t.id}
                className={`h-9 px-3 rounded-lg text-[12px] font-semibold border whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                  quickTab === t.id
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-[#F3F4F6]'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category strip */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {['All', ...CATEGORIES].map((cat) => {
            const count = categoryCounts[cat] || 0;
            const active = catFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`text-[12px] font-medium px-2.5 py-1 rounded-lg border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F9FAFB] text-[#4B5563] border-[#E5E7EB] hover:border-[#9CA3AF] hover:text-[#111827]'
                }`}
              >
                {cat !== 'All' && <CategoryIcon category={cat} className="w-3 h-3 opacity-80" />}
                {cat}
                {count > 0 && (
                  <span
                    className={`font-mono text-[10px] px-1 rounded tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#E5E7EB] text-[#4B5563]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Detailed filters row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <select
            aria-label="Filter by condition"
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#2563EB] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
          >
            <option value="All">Condition: All</option>
            {ITEM_CONDITIONS.map((c) => (
              <option key={c} value={c}>
                Condition: {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#2563EB] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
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
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#2563EB] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
          >
            <option value="All">Pickup: All</option>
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
              locTimer.current = setTimeout(() => setLocationQuery(v), 200);
            }}
            placeholder="City or country…"
            className="h-8 text-[12px] border border-[#E5E7EB] focus:border-[#2563EB] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
          />

          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#2563EB] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827] col-span-2 sm:col-span-1"
          >
            <option value="newest">Sort: Newest</option>
            <option value="liked">Sort: Most liked</option>
            <option value="quantity">Sort: Highest qty</option>
            <option value="trusted">Sort: Verified donors</option>
          </select>
        </div>

        {/* Active filter chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F3F4F6]">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] px-2 py-0.5 rounded-md"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={chip.clear}
                  aria-label={`Remove filter ${chip.label}`}
                  className="hover:text-[#1D4ED8]"
                >
                  <IconX className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="text-[11.5px] font-semibold text-[#6B7280] hover:text-[#111827] ml-1 underline"
            >
              Clear all
            </button>
          </div>
        )}
      </search>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="bg-white border border-red-200 rounded-xl p-10 text-center">
          <p className="text-red-700 text-[13.5px] font-medium mb-3">{error}</p>
          <button type="button" onClick={loadData} className="text-[#2563EB] text-[13px] font-semibold underline">
            Try again
          </button>
        </div>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<IconGlobe className="w-6 h-6" />}
          title={
            quickTab === 'saved'
              ? 'No saved listings yet'
              : quickTab === 'liked'
              ? 'No liked listings yet'
              : searchQuery
              ? `No results for "${searchQuery}"`
              : 'No matching listings'
          }
          body={
            quickTab === 'saved'
              ? 'Click the bookmark icon on any listing to save it here.'
              : quickTab === 'liked'
              ? 'Click the heart icon on any listing to like it.'
              : activeChips.length > 0
              ? 'Try removing one of your active filters to see more surplus items.'
              : isDonor
              ? 'Publish the first surplus lot for schools or community recipients.'
              : 'Check back soon as donors add new surplus items.'
          }
          action={activeChips.length > 0 ? 'Clear Filters' : isDonor ? 'Post an Item' : null}
          onAction={() => {
            if (activeChips.length > 0) clearFilters();
            else onPostItem?.();
          }}
        />
      ) : (
        <>
          <div
            className={
              viewMode === 'list'
                ? 'space-y-3'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
            }
          >
            {paginated.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                user={user}
                viewMode={viewMode}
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
            <div className="flex justify-center mt-6">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 12)}
                className="bg-white border border-[#D1D5DB] hover:border-[#111827] text-[#111827] font-semibold px-6 py-2 rounded-lg transition-colors text-[13px]"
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
