import { useEffect, useMemo, useState } from 'react';
import { fetchListingPreview } from '../../lib/api';
import {
  CATEGORIES,
  CONDITION_BADGE,
  ITEM_CONDITIONS,
  PICKUP_METHODS,
  REGIONS,
  inferRegionFromCountry,
} from '../../lib/constants';
import { copyToClipboard, parseListingImages, timeAgo } from '../../lib/format';
import {
  CategoryIcon,
  IconBox,
  IconCopy,
  IconMapPin,
  IconPlus,
  IconX,
} from '../../components/Icons';

export default function LandingListingPreview({
  searchQuery = '',
  onSearchChange,
  initialLocation = '',
  onClearLocation,
  onAuth,
  onSelectListing,
  onToast,
}) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [conditionFilter, setConditionFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [pickupFilter, setPickupFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState(initialLocation);
  const [sortBy, setSortBy] = useState('newest');
  const [failedImgs, setFailedImgs] = useState(() => new Set());

  useEffect(() => {
    if (initialLocation) setLocationFilter(initialLocation);
  }, [initialLocation]);

  useEffect(() => {
    let active = true;
    fetchListingPreview(24)
      .then((data) => {
        if (active) setListings(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = { All: listings.length };
    for (const l of listings) {
      if (l.category) counts[l.category] = (counts[l.category] || 0) + 1;
    }
    return counts;
  }, [listings]);

  const filtered = useMemo(() => {
    let rows = listings;
    if (activeCategory !== 'All') {
      rows = rows.filter((l) => l.category === activeCategory);
    }
    if (conditionFilter !== 'All') {
      rows = rows.filter((l) => (l.condition || 'Good') === conditionFilter);
    }
    if (pickupFilter !== 'All') {
      rows = rows.filter((l) => (l.pickup_method || 'Local Pickup') === pickupFilter);
    }
    if (regionFilter !== 'All Regions') {
      const rLower = regionFilter.toLowerCase();
      rows = rows.filter((l) => {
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
    if (locationFilter.trim()) {
      const lq = locationFilter.trim().toLowerCase();
      rows = rows.filter(
        (l) =>
          (l.location || '').toLowerCase().includes(lq) ||
          (l.country || '').toLowerCase().includes(lq) ||
          (l.region_country || '').toLowerCase().includes(lq)
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      rows = rows.filter(
        (l) =>
          (l.title || '').toLowerCase().includes(q) ||
          (l.description || '').toLowerCase().includes(q) ||
          (l.category || '').toLowerCase().includes(q) ||
          (l.location || '').toLowerCase().includes(q) ||
          (l.country || '').toLowerCase().includes(q) ||
          (l.organization || l.owner_org_name || l.owner_username || '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'quantity') {
      return [...rows].sort((a, b) => (b.quantity || 0) - (a.quantity || 0));
    }
    return rows;
  }, [listings, activeCategory, conditionFilter, pickupFilter, regionFilter, locationFilter, searchQuery, sortBy]);

  const hasFilters =
    activeCategory !== 'All' ||
    conditionFilter !== 'All' ||
    pickupFilter !== 'All' ||
    regionFilter !== 'All Regions' ||
    Boolean(locationFilter.trim()) ||
    Boolean(searchQuery.trim());

  const clearAll = () => {
    setActiveCategory('All');
    setConditionFilter('All');
    setPickupFilter('All');
    setRegionFilter('All Regions');
    setLocationFilter('');
    onClearLocation?.();
    onSearchChange?.('');
  };

  const handleCopyCommunityLink = async () => {
    const loc = locationFilter.trim();
    if (!loc) return;
    const url = `${window.location.origin}/?loc=${encodeURIComponent(loc)}`;
    const copied = await copyToClipboard(url);
    onToast?.(
      copied ? `Local feed link copied for "${loc}".` : 'Could not copy link.',
      copied ? 'success' : 'error'
    );
  };

  return (
    <section id="catalog-preview" className="py-8 bg-[#F7F8F9] border-b border-[#E5E7EB] scroll-mt-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Category pill strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-3">
          {['All', ...CATEGORIES].map((cat) => {
            const count = categoryCounts[cat] || 0;
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium border whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                }`}
              >
                {cat !== 'All' && <CategoryIcon category={cat} className="w-3.5 h-3.5 opacity-80" />}
                <span>{cat}</span>
                {count > 0 && (
                  <span
                    className={`font-mono text-[10.5px] px-1.5 py-0.2 rounded tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F3F4F6] text-[#6B7280]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Clean marketplace filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by condition"
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="h-8 text-[12.5px] font-medium bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 text-[#111827]"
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
              className="h-8 text-[12.5px] font-medium bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 text-[#111827]"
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
              className="h-8 text-[12.5px] font-medium bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 text-[#111827]"
            >
              <option value="All">Pickup: All</option>
              {PICKUP_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            <input
              type="search"
              aria-label="Filter by city, building, or campus"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="City, building, or campus…"
              className="h-8 w-48 text-[12.5px] bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 text-[#111827] placeholder-[#6B7280]"
            />

            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-[12px] font-medium text-[#111827] hover:bg-[#E5E7EB] rounded-lg transition-colors"
              >
                <IconX className="w-3 h-3" /> Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[12.5px] text-[#6B7280] tabular-nums">
              {loading ? 'Loading…' : `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}`}
            </span>
            <select
              aria-label="Sort items"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-8 text-[12.5px] font-medium bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] focus:border-[#111827] focus:outline-none rounded-lg px-2.5 text-[#111827]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="quantity">Sort: Highest qty</option>
            </select>
          </div>
        </div>

        {/* Local community / building banner when filtered by location */}
        {locationFilter.trim() && (
          <div className="mb-4 bg-white border border-[#E5E7EB] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[#111827] text-white flex items-center justify-center shrink-0">
                <IconMapPin className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#111827] truncate">
                  Local feed: {locationFilter.trim()}
                </p>
                <p className="text-[11.5px] text-[#6B7280]">
                  Showing items matching this city, neighborhood, building, or campus.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyCommunityLink}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold text-[#111827] bg-[#F3F4F6] hover:bg-[#E5E7EB] rounded-lg transition-colors"
              >
                <IconCopy className="w-3.5 h-3.5" /> Copy local link
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocationFilter('');
                  onClearLocation?.();
                }}
                className="h-8 px-2.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827]"
              >
                All areas
              </button>
            </div>
          </div>
        )}

        {/* Product grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-[#F3F4F6]" />
                <div className="p-3.5 space-y-2">
                  <div className="h-4 bg-[#F3F4F6] rounded w-3/4" />
                  <div className="h-3 bg-[#F3F4F6] rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center">
            <div className="w-11 h-11 rounded-xl bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center mx-auto mb-3">
              <IconBox className="w-5 h-5" />
            </div>
            <h2 className="text-[15.5px] font-semibold text-[#111827] mb-1">
              {hasFilters ? 'No items match those filters' : 'No surplus items posted yet'}
            </h2>
            <p className="text-[13px] text-[#6B7280] max-w-md mx-auto mb-4">
              {hasFilters
                ? 'Try clearing a filter or broadening your search.'
                : 'Be the first to list working equipment, furniture, books, or supplies free.'}
            </p>
            <div className="flex items-center justify-center gap-2.5">
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="bg-white hover:bg-[#F3F4F6] text-[#111827] border border-[#D1D5DB] text-[13px] font-semibold px-4 py-2 rounded-lg"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={onAuth}
                className="inline-flex items-center gap-1.5 bg-[#111827] hover:bg-[#1F2937] text-white text-[13px] font-semibold px-4 py-2 rounded-lg"
              >
                <IconPlus className="w-3.5 h-3.5" /> Post an item free
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((listing) => {
              const imgUrl = parseListingImages(listing)[0] || null;
              const condCls = CONDITION_BADGE[listing.condition] || CONDITION_BADGE.Good;
              return (
                <article
                  key={listing.id}
                  onClick={() => onSelectListing?.(listing)}
                  className="group bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] hover:shadow-sm rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all"
                >
                  <div className="relative aspect-[4/3] bg-[#F3F4F6] overflow-hidden">
                    {imgUrl && !failedImgs.has(listing.id) ? (
                      <img
                        src={imgUrl}
                        alt={listing.title}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedImgs((prev) => {
                            const next = new Set(prev);
                            next.add(listing.id);
                            return next;
                          })
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#9CA3AF] gap-1.5">
                        <CategoryIcon category={listing.category} className="w-8 h-8" />
                        <span className="text-[11px] font-medium">{listing.category || 'Surplus'}</span>
                      </div>
                    )}
                    {(listing.status === 'pending' || listing.status === 'claimed') && (
                      <span className="absolute top-2.5 right-2.5 bg-amber-50/95 text-amber-800 border border-amber-200 text-[10.5px] font-semibold px-2 py-0.5 rounded-md">
                        Pending Pickup
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 flex flex-col flex-1">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-[14px] text-[#111827] group-hover:underline leading-snug line-clamp-1">
                        {listing.title}
                      </h3>
                      {listing.created_at && (
                        <span className="text-[11px] text-[#9CA3AF] shrink-0">
                          {timeAgo(listing.created_at)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap mb-2">
                      <span className="text-[11px] font-medium text-[#4B5563] bg-[#F3F4F6] px-2 py-0.5 rounded">
                        {listing.category || 'Other'}
                      </span>
                      {listing.condition && (
                        <span className={`text-[11px] font-medium border px-2 py-0.5 rounded ${condCls}`}>
                          {listing.condition}
                        </span>
                      )}
                    </div>

                    {listing.description && (
                      <p className="text-[12.5px] text-[#6B7280] leading-relaxed line-clamp-2 mb-2.5">
                        {listing.description}
                      </p>
                    )}

                    <div className="mt-auto pt-2.5 border-t border-[#F3F4F6] flex items-center justify-between gap-2 text-[11.5px] text-[#6B7280]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <IconMapPin className="w-3 h-3 shrink-0" />
                        {[listing.location, listing.country].filter(Boolean).join(', ') || 'Location in details'}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#111827] tabular-nums shrink-0">
                        Qty {listing.quantity || 1}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Clean marketplace CTA strip */}
        <div className="mt-6 bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[14px] font-semibold text-[#111827]">
              Have usable laptops, furniture, books, or supplies you no longer need?
            </p>
            <p className="text-[12.5px] text-[#6B7280]">
              Post your surplus free in under two minutes and verify handoff in person with a 6-digit PIN.
            </p>
          </div>
          <button
            type="button"
            onClick={onAuth}
            className="inline-flex items-center justify-center gap-1.5 bg-[#111827] hover:bg-[#1F2937] text-white font-semibold px-4 py-2 rounded-lg text-[13px] shrink-0 transition-colors"
          >
            <IconPlus className="w-3.5 h-3.5" /> List surplus free
          </button>
        </div>
      </div>
    </section>
  );
}
