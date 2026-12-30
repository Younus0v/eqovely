import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ListingCard from './ListingCard';
import ListingDetailModal from './ListingDetailModal';
import { RecipientPinModal } from './TransferModals';
import { EmptyState, SkeletonCard } from '../../components/FeedbackUI';
import {
  CategoryIcon,
  IconBookmark,
  IconCopy,
  IconGlobe,
  IconGrid,
  IconList,
  IconLoader,
  IconMapPin,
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
  LISTINGS_PAGE_SIZE,
  claimListing,
  fetchListingById,
  fetchListingsPage,
  fetchMyFlaggedIds,
  fetchSavedListingIds,
  toggleSavedListing,
} from '../../lib/api';
import { trackEvent } from '../../lib/analytics';
import { copyToClipboard } from '../../lib/format';
import { catalogCache } from '../../lib/catalogCache';
import { useToast } from '../../contexts/ToastContext';

export default function ListingsCatalog({
  user,
  refreshTrigger,
  deepLinkListingId,
  onClearDeepLink,
  initialLocation = '',
  onClearInitialLocation,
  onOpenChat,
  onListingsLoaded,
  onRefresh,
  onPostItem,
}) {
  const cacheKey = user?.id || 'guest';
  const cached = catalogCache.get(cacheKey);

  const [listings, setListings] = useState(() => cached?.listings || []);
  const [flaggedIds, setFlaggedIds] = useState(() => cached?.flaggedIds || new Set());
  const [savedIds, setSavedIds] = useState(() => cached?.savedIds || new Set());
  const [hasMoreServer, setHasMoreServer] = useState(() => Boolean(cached?.hasMoreServer));
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(() => !cached);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(12);

  // Filters & view state — claimed items stay visible until PIN-verified (transferred)
  const [quickTab, setQuickTab] = useState('all'); // all | available | saved
  const [catFilter, setCatFilter] = useState('All');
  const [conditionFilter, setConditionFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [pickupFilter, setPickupFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid'); // grid | list
  const [locationInput, setLocationInput] = useState(initialLocation);
  const [locationQuery, setLocationQuery] = useState(initialLocation);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialLocation) {
      setLocationInput(initialLocation);
      setLocationQuery(initialLocation);
    }
  }, [initialLocation]);

  const [selectedListingId, setSelectedListingId] = useState(null);
  const [pinModalData, setPinModalData] = useState(null);

  const searchInputRef = useRef(null);
  const searchTimer = useRef(null);
  const locTimer = useRef(null);
  const showToast = useToast();

  useEffect(() => {
    return () => {
      clearTimeout(searchTimer.current);
      clearTimeout(locTimer.current);
    };
  }, []);

  useEffect(() => {
    onListingsLoaded?.(listings);
  }, [listings, onListingsLoaded]);

  // Keyboard "/" shortcut to focus search (like Linear / GitHub)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadData = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent && !catalogCache.has(cacheKey)) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);
      try {
        const [page, myFlags, mySaved] = await Promise.all([
          fetchListingsPage({ offset: 0, limit: LISTINGS_PAGE_SIZE }),
          user ? fetchMyFlaggedIds(user.id) : Promise.resolve(new Set()),
          user ? fetchSavedListingIds(user.id) : Promise.resolve(new Set()),
        ]);
        catalogCache.set(cacheKey, {
          listings: page.rows,
          flaggedIds: myFlags,
          savedIds: mySaved,
          hasMoreServer: page.hasMore,
        });
        setListings(page.rows);
        setHasMoreServer(page.hasMore);
        setFlaggedIds(myFlags);
        setSavedIds(mySaved);
      } catch (err) {
        if (!catalogCache.has(cacheKey)) {
          setError(err.message || 'Unable to load listings.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cacheKey, user]
  );

  useEffect(() => {
    loadData({ silent: catalogCache.has(cacheKey) });
  }, [loadData, refreshTrigger, cacheKey]);

  useEffect(() => {
    if (!deepLinkListingId || loading) return;
    const target = listings.find((l) => String(l.id) === String(deepLinkListingId));
    if (target) {
      setSelectedListingId(target.id);
      onClearDeepLink?.();
      return;
    }
    let active = true;
    fetchListingById(deepLinkListingId)
      .then((fetched) => {
        if (!active) return;
        if (fetched) {
          setListings((prev) => (prev.some((x) => x.id === fetched.id) ? prev : [fetched, ...prev]));
          setSelectedListingId(fetched.id);
        } else {
          showToast('That listing is no longer available.', 'info');
        }
        onClearDeepLink?.();
      })
      .catch(() => {
        if (active) onClearDeepLink?.();
      });
    return () => {
      active = false;
    };
  }, [deepLinkListingId, loading, listings, onClearDeepLink, showToast]);

  useEffect(() => {
    setVisibleCount(12);
  }, [quickTab, catFilter, conditionFilter, regionFilter, pickupFilter, sortBy, locationQuery, searchQuery]);

  const handleClaimRequest = useCallback(
    async (listing) => {
      try {
        const res = await claimListing(listing.id);
        trackEvent('listing_claimed', { category: listing.category || 'Other' });
        setListings((prev) => {
          const updated = prev.map((l) =>
            l.id === listing.id ? { ...l, status: 'pending', claimer_id: user?.id } : l
          );
          const entry = catalogCache.get(cacheKey);
          if (entry) catalogCache.set(cacheKey, { ...entry, listings: updated });
          return updated;
        });
        setPinModalData({ pin: res.pin, listing });
        showToast('Item claimed! Your 6-digit pickup code is saved under Claimed.', 'success');
        onRefresh?.();
        return true;
      } catch (err) {
        showToast(err.message || 'Could not claim this listing.', 'error');
        return false;
      }
    },
    [cacheKey, user?.id, showToast, onRefresh]
  );

  const handleToggleSave = useCallback(
    async (listingId) => {
      if (!user?.id) return;
      const wasSaved = savedIds.has(listingId);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(listingId);
        else next.add(listingId);
        const entry = catalogCache.get(cacheKey);
        if (entry) catalogCache.set(cacheKey, { ...entry, savedIds: next });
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
    [cacheKey, user?.id, savedIds, showToast]
  );

  const activeListings = useMemo(
    () => listings.filter((l) => l.status !== 'transferred'),
    [listings]
  );

  const availableListings = useMemo(
    () => activeListings.filter((l) => l.status === 'available'),
    [activeListings]
  );

  const baseForTab = useMemo(() => {
    if (quickTab === 'available') return availableListings;
    if (quickTab === 'saved') return activeListings.filter((l) => savedIds.has(l.id));
    return activeListings;
  }, [quickTab, activeListings, availableListings, savedIds]);

  const filtered = useMemo(() => {
    let f = baseForTab;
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
    baseForTab,
    catFilter,
    conditionFilter,
    pickupFilter,
    regionFilter,
    locationQuery,
    searchQuery,
    sortBy,
  ]);

  const categoryCounts = useMemo(() => {
    const counts = { All: baseForTab.length };
    for (const l of baseForTab) {
      if (l.category) counts[l.category] = (counts[l.category] || 0) + 1;
    }
    return counts;
  }, [baseForTab]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (quickTab !== 'all') {
      chips.push({
        key: 'quickTab',
        label: quickTab === 'available' ? 'Available only' : 'Saved',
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
        label: `Area: ${locationQuery.trim()}`,
        clear: () => {
          setLocationInput('');
          setLocationQuery('');
          onClearInitialLocation?.();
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
  }, [quickTab, catFilter, conditionFilter, regionFilter, pickupFilter, locationQuery, searchQuery, onClearInitialLocation]);

  const localAreas = useMemo(() => {
    const counts = new Map();
    for (const l of activeListings) {
      const loc = (l.location || '').trim();
      if (!loc) continue;
      counts.set(loc, (counts.get(loc) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));
  }, [activeListings]);

  const clearFilters = () => {
    setQuickTab('all');
    setCatFilter('All');
    setConditionFilter('All');
    setPickupFilter('All');
    setRegionFilter('All Regions');
    setLocationInput('');
    setLocationQuery('');
    onClearInitialLocation?.();
    setSearchInput('');
    setSearchQuery('');
  };

  const handleCopyLocalLink = async () => {
    const loc = locationQuery.trim();
    if (!loc) return;
    const url = `${window.location.origin}/?loc=${encodeURIComponent(loc)}`;
    const copied = await copyToClipboard(url);
    showToast(
      copied ? `Shareable link copied for "${loc}" community.` : 'Could not copy link.',
      copied ? 'success' : 'error'
    );
  };

  const paginated = filtered.slice(0, visibleCount);
  const hasMoreLocal = filtered.length > visibleCount;
  const hasMore = hasMoreLocal || hasMoreServer;

  const handleLoadMore = async () => {
    if (hasMoreLocal) {
      setVisibleCount((c) => c + 12);
      return;
    }
    if (!hasMoreServer || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchListingsPage({ offset: listings.length, limit: LISTINGS_PAGE_SIZE });
      setListings((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        const merged = [...prev, ...page.rows.filter((x) => !seen.has(x.id))];
        const entry = catalogCache.get(cacheKey);
        if (entry) {
          catalogCache.set(cacheKey, { ...entry, listings: merged, hasMoreServer: page.hasMore });
        }
        return merged;
      });
      setHasMoreServer(page.hasMore);
      setVisibleCount((c) => c + 12);
    } catch (err) {
      showToast(err.message || 'Could not load more listings.', 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div>
      {/* Top marketplace header + view toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-[20px] font-bold text-[#111827]">
            Marketplace
          </h1>
          <p className="text-[12.5px] text-[#6B7280]">
            {loading
              ? 'Loading items…'
              : `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'} shown · ${availableListings.length} available`}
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
            onClick={() => loadData({ silent: true })}
            disabled={loading || refreshing}
            className="h-8 text-[12px] font-semibold text-[#374151] hover:bg-[#F3F4F6] bg-white border border-[#E5E7EB] px-3 rounded-lg flex items-center gap-1.5"
          >
            {(loading || refreshing) && <IconLoader className="w-3.5 h-3.5" />} Refresh
          </button>
        </div>
      </div>

      {/* Search & filter controls */}
      <div role="search" aria-label="Filter surplus listings" className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 mb-5 space-y-3">
        {/* Search row + quick views */}
        <div className="flex flex-col lg:flex-row gap-2.5">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
              <IconSearch className="w-4 h-4" />
            </span>
            <input
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => {
                const v = e.target.value;
                setSearchInput(v);
                clearTimeout(searchTimer.current);
                searchTimer.current = setTimeout(() => setSearchQuery(v), 150);
              }}
              placeholder="Search items, categories, cities, or donors…  (press /)"
              aria-label="Search listings"
              autoCorrect="off"
              spellCheck={false}
              className="w-full h-9 pl-9 pr-9 text-[13px] bg-[#F7F8F9] focus:bg-white border border-[#E5E7EB] focus:border-[#111827] rounded-lg focus:outline-none text-[#111827]"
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
              { id: 'available', label: `Available (${availableListings.length})` },
              { id: 'saved', label: `Saved (${savedIds.size})`, icon: <IconBookmark filled={quickTab === 'saved'} className="w-3 h-3" /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setQuickTab(t.id)}
                aria-pressed={quickTab === t.id}
                className={`h-9 px-3 rounded-lg text-[12px] font-semibold border whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                  quickTab === t.id
                    ? 'bg-[#111827] text-white border-[#111827]'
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
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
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
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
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
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
          >
            <option value="All">Pickup: All</option>
            {PICKUP_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>

          <input
            aria-label="Filter by city, building, or campus"
            type="search"
            value={locationInput}
            onChange={(e) => {
              const v = e.target.value;
              setLocationInput(v);
              clearTimeout(locTimer.current);
              locTimer.current = setTimeout(() => setLocationQuery(v), 150);
            }}
            placeholder="City, building, or campus…"
            className="h-8 text-[12px] border border-[#E5E7EB] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827]"
          />

          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-8 text-[12px] font-medium border border-[#E5E7EB] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 bg-white text-[#111827] col-span-2 sm:col-span-1"
          >
            <option value="newest">Sort: Newest</option>
            <option value="quantity">Sort: Highest qty</option>
            <option value="trusted">Sort: Verified donors</option>
          </select>
        </div>

        {/* Quick local neighborhood / building / campus jump pills */}
        {localAreas.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-[#F3F4F6]">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B7280] whitespace-nowrap mr-0.5">
              <IconMapPin className="w-3 h-3" /> Local areas:
            </span>
            {localAreas.map((area) => {
              const active = locationQuery.trim().toLowerCase() === area.name.toLowerCase();
              return (
                <button
                  key={area.name}
                  type="button"
                  onClick={() => {
                    if (active) {
                      setLocationInput('');
                      setLocationQuery('');
                      onClearInitialLocation?.();
                    } else {
                      setLocationInput(area.name);
                      setLocationQuery(area.name);
                    }
                  }}
                  className={`text-[11.5px] font-medium px-2 py-0.5 rounded-md border whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-[#F9FAFB] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                  }`}
                >
                  {area.name} ({area.count})
                </button>
              );
            })}
          </div>
        )}

        {/* Active filter chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F3F4F6]">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium bg-[#F3F4F6] text-[#111827] border border-[#E5E7EB] px-2 py-0.5 rounded-md"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={chip.clear}
                  aria-label={`Remove filter ${chip.label}`}
                  className="text-[#6B7280] hover:text-[#111827]"
                >
                  <IconX className="w-3 h-3" />
                </button>
              </span>
            ))}
            {locationQuery.trim() && (
              <button
                type="button"
                onClick={handleCopyLocalLink}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold bg-[#111827] text-white px-2.5 py-0.5 rounded-md hover:bg-[#1F2937]"
              >
                <IconCopy className="w-3 h-3" /> Copy local link
              </button>
            )}
            <button
              type="button"
              onClick={clearFilters}
              className="text-[11.5px] font-semibold text-[#6B7280] hover:text-[#111827] ml-1 underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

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
          <button type="button" onClick={() => loadData()} className="text-[#111827] text-[13px] font-semibold underline">
            Try again
          </button>
        </div>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<IconGlobe className="w-6 h-6" />}
          title={
            quickTab === 'saved'
              ? 'No saved listings yet'
              : searchQuery
              ? `No results for "${searchQuery}"`
              : 'No matching listings'
          }
          body={
            quickTab === 'saved'
              ? 'Click the bookmark icon on any listing to save it here.'
              : activeChips.length > 0
              ? 'Try removing one of your active filters or be the first to post an item in this area.'
              : 'Publish a free surplus item for your building, campus, school, or neighborhood.'
          }
          action={activeChips.length > 0 ? 'Clear Filters' : 'Post an Item'}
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
                onToggleSave={handleToggleSave}
                onClaimRequest={handleClaimRequest}
                onDelete={(id) =>
                  setListings((p) => {
                    const next = p.filter((x) => x.id !== id);
                    const entry = catalogCache.get(cacheKey);
                    if (entry) catalogCache.set(cacheKey, { ...entry, listings: next });
                    return next;
                  })
                }
                onTransferred={(id) => {
                  setListings((p) => {
                    const next = p.map((x) => (x.id === id ? { ...x, status: 'transferred' } : x));
                    const entry = catalogCache.get(cacheKey);
                    if (entry) catalogCache.set(cacheKey, { ...entry, listings: next });
                    return next;
                  });
                  onRefresh?.();
                }}
                onUpdate={(updated) =>
                  setListings((p) => {
                    const next = p.map((x) => (x.id === updated.id ? updated : x));
                    const entry = catalogCache.get(cacheKey);
                    if (entry) catalogCache.set(cacheKey, { ...entry, listings: next });
                    return next;
                  })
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
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 bg-white border border-[#D1D5DB] hover:border-[#111827] disabled:opacity-50 text-[#111827] font-semibold px-6 py-2 rounded-lg transition-colors text-[13px]"
              >
                {loadingMore ? (
                  <>
                    <IconLoader className="w-3.5 h-3.5" /> Loading more…
                  </>
                ) : hasMoreLocal ? (
                  `Load more (${filtered.length - visibleCount} remaining)`
                ) : (
                  'Load older listings'
                )}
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
            onToggleSave={handleToggleSave}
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
