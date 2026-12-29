import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ListingCard from './ListingCard';
import ListingDetailModal from './ListingDetailModal';
import { RecipientPinModal } from './TransferModals';
import { EmptyState, SkeletonCard } from '../../components/FeedbackUI';
import { IconDownload, IconGlobe, IconLoader, IconSearch, IconX } from '../../components/Icons';
import { CATEGORIES, REGIONS } from '../../lib/constants';
import { claimListing, fetchListings, fetchMyFlaggedIds } from '../../lib/api';
import { downloadImpactReport } from '../../lib/format';
import { useToast } from '../../contexts/ToastContext';

export default function ListingsCatalog({
  user,
  isAdmin,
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(9);
  const [catFilter, setCatFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [locationInput, setLocationInput] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedListing, setSelectedListing] = useState(null);
  const [pinModalData, setPinModalData] = useState(null);

  const searchTimer = useRef(null);
  const locTimer = useRef(null);
  const showToast = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, myFlags] = await Promise.all([
        fetchListings(),
        user ? fetchMyFlaggedIds(user.id) : Promise.resolve(new Set()),
      ]);
      setListings(rows);
      setFlaggedIds(myFlags);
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

  // Open ?listing=<id> deep links cleanly once listings load
  useEffect(() => {
    if (!deepLinkListingId || listings.length === 0) return;
    const target = listings.find((l) => String(l.id) === String(deepLinkListingId));
    if (target) {
      setSelectedListing(target);
      onClearDeepLink?.();
    }
  }, [deepLinkListingId, listings, onClearDeepLink]);

  useEffect(() => {
    setVisibleCount(9);
  }, [catFilter, regionFilter, locationQuery, searchQuery]);

  const handleClaimRequest = useCallback(
    async (listing, claimReason = null) => {
      try {
        const res = await claimListing(listing.id, claimReason);
        setListings((prev) =>
          prev.map((l) =>
            l.id === listing.id
              ? { ...l, status: 'pending', claimer_id: user?.id, claim_reason: claimReason }
              : l
          )
        );
        setPinModalData({ pin: res.pin, listing });
        showToast('Item claimed! Show your 6-digit PIN at pickup.', 'success');
        onRefresh?.();
      } catch (err) {
        showToast(err.message || 'Could not claim this listing.', 'error');
      }
    },
    [user?.id, showToast, onRefresh]
  );

  const activeListings = useMemo(
    () => listings.filter((l) => l.status !== 'transferred'),
    [listings]
  );

  const transferredCount = useMemo(
    () => listings.filter((l) => l.status === 'transferred').length,
    [listings]
  );

  const filtered = useMemo(() => {
    let f = activeListings;
    if (catFilter !== 'All') {
      f = f.filter((l) => l.category === catFilter);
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
    return f;
  }, [activeListings, catFilter, regionFilter, locationQuery, searchQuery]);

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

  const paginated = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  return (
    <div>
      {/* Stats bar + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="grid grid-cols-2 gap-3 flex-1 min-w-[240px]">
          <div className="bg-white border border-slate-100 rounded-2xl px-4 py-3.5 shadow-sm">
            <div className="text-xl font-bold text-slate-900">{activeListings.length}</div>
            <div className="text-[12px] font-semibold text-slate-600">Active Listings</div>
          </div>
          <div className="bg-green-50 border border-green-100 rounded-2xl px-4 py-3.5">
            <div className="text-xl font-bold text-green-700">{transferredCount}</div>
            <div className="text-[12px] font-semibold text-green-800">Verified Transfers</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => downloadImpactReport(listings)}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-2 rounded-xl"
            >
              <IconDownload /> Impact Report
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="text-[13px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl flex items-center gap-1.5"
          >
            {loading && <IconLoader />} Refresh
          </button>
        </div>
      </div>

      {/* Accessible <search> landmark */}
      <search aria-label="Filter surplus listings" className="space-y-3 mb-6">
        <div className="relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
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
            className="w-full pl-10 pr-10 py-3 text-[14px] bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 shadow-sm"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchQuery('');
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
            >
              <IconX />
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {['All', ...CATEGORIES].map((cat) => {
            const count = categoryCounts[cat] || 0;
            const active = catFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`text-[12px] font-medium px-3.5 py-1.5 rounded-full border transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                }`}
              >
                {cat}
                {count > 0 && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="filter-region" className="text-[12px] font-medium text-slate-500 shrink-0">
              Region:
            </label>
            <select
              id="filter-region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="text-[12px] font-medium border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 flex-1">
            <label htmlFor="filter-loc" className="text-[12px] font-medium text-slate-500 shrink-0">
              Location:
            </label>
            <input
              id="filter-loc"
              type="search"
              value={locationInput}
              onChange={(e) => {
                const v = e.target.value;
                setLocationInput(v);
                clearTimeout(locTimer.current);
                locTimer.current = setTimeout(() => setLocationQuery(v), 250);
              }}
              placeholder="Filter by city or country…"
              className="flex-1 text-[12px] border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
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
        <div className="bg-white border border-red-100 rounded-2xl p-10 text-center">
          <p className="text-red-600 text-[14px] font-medium mb-3">{error}</p>
          <button type="button" onClick={loadData} className="text-blue-600 text-[13px] font-semibold hover:underline">
            Try again
          </button>
        </div>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<IconGlobe className="w-8 h-8" />}
          title={searchQuery ? `No results for "${searchQuery}"` : 'No matching listings'}
          body={
            searchQuery || catFilter !== 'All' || regionFilter !== 'All Regions' || locationQuery
              ? 'Try clearing or broadening your filters.'
              : isDonor
              ? 'Post the first surplus item for recipients in need.'
              : 'Check back soon — donors add new items regularly.'
          }
          action={
            searchQuery || catFilter !== 'All' || regionFilter !== 'All Regions' || locationQuery
              ? 'Clear Filters'
              : isDonor
              ? 'Post an Item'
              : null
          }
          onAction={() => {
            if (searchQuery || catFilter !== 'All' || regionFilter !== 'All Regions' || locationQuery) {
              setSearchInput('');
              setSearchQuery('');
              setCatFilter('All');
              setRegionFilter('All Regions');
              setLocationInput('');
              setLocationQuery('');
            } else {
              onPostItem?.();
            }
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
                onCardClick={() => setSelectedListing(listing)}
                onToast={showToast}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center mt-8">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 9)}
                className="bg-white border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-600 font-semibold px-8 py-3 rounded-2xl transition-all shadow-sm"
              >
                Load more ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          user={user}
          onClose={() => setSelectedListing(null)}
          onClaimRequest={handleClaimRequest}
          onOpenChat={onOpenChat}
          onToast={showToast}
        />
      )}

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
