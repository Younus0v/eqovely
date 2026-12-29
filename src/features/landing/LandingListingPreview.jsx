import { useEffect, useMemo, useState } from 'react';
import { fetchListingPreview } from '../../lib/api';
import { CATEGORIES, CATEGORY_COLORS } from '../../lib/constants';
import { parseListingImages, timeAgo } from '../../lib/format';
import { IconArrow, IconBox, IconMapPin, IconPlus } from '../../components/Icons';

const LAUNCH_CATEGORIES = [
  {
    name: 'Technology',
    examples: 'Laptops, monitors, keyboards, projectors, networking gear',
  },
  {
    name: 'Furniture',
    examples: 'Desks, classroom chairs, shelving, tables, storage cabinets',
  },
  {
    name: 'Educational Materials',
    examples: 'Calculators, whiteboards, notebooks, art & classroom kits',
  },
  {
    name: 'Books & Media',
    examples: 'Textbooks, library collections, study guides, instruments',
  },
  {
    name: 'Office Supplies',
    examples: 'Printers, paper reams, binders, organizers, stationery',
  },
  {
    name: 'Clothing & Textiles',
    examples: 'Clean winter coats, backpacks, uniforms, everyday apparel',
  },
  {
    name: 'Tools & Hardware',
    examples: 'Non-hazardous hand tools, workbenches, lighting, storage bins',
  },
  {
    name: 'Other',
    examples: 'Safe, durable everyday goods ready for immediate reuse',
  },
];

export default function LandingListingPreview({ onAuth, onSelectListing }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    let active = true;
    fetchListingPreview(9)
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

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return listings;
    return listings.filter((l) => l.category === activeCategory);
  }, [listings, activeCategory]);

  const availableCategories = useMemo(() => {
    const present = new Set(listings.map((l) => l.category).filter(Boolean));
    return ['All', ...CATEGORIES.filter((c) => present.has(c))];
  }, [listings]);

  return (
    <section id="catalog-preview" className="py-20 bg-white border-b border-[#DDE2E7] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-[30px] sm:text-[36px] font-bold text-[#141619] tracking-[-0.025em] mb-2">
              {listings.length > 0 ? 'Available surplus right now' : 'What moves through Eqovely'}
            </h2>
            <p className="text-[15px] text-[#596470] max-w-xl leading-relaxed">
              {listings.length > 0
                ? 'Browse real items posted by donors. Sign in free to bookmark, message the donor, or reserve an item with a 6-digit pickup code.'
                : 'Our catalog is open for founding donors and verified schools. Publish surplus gear in two minutes or join as a recipient to claim incoming lots.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onAuth}
            className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#141619] hover:text-[#DC2626] transition-colors shrink-0"
          >
            {listings.length > 0 ? 'Open full marketplace' : 'Join free to get started'} <IconArrow />
          </button>
        </div>

        {availableCategories.length > 2 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`text-[12.5px] font-medium px-3.5 py-1.5 rounded-lg border transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#141619] text-white border-[#141619]'
                    : 'bg-[#F8F9FA] text-[#596470] border-[#DDE2E7] hover:border-[#141619] hover:text-[#141619]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-[#F8F9FA] border border-[#DDE2E7] rounded-xl overflow-hidden animate-pulse">
                <div className="w-full h-44 bg-[#EEF1F4]" />
                <div className="p-5 space-y-2.5">
                  <div className="h-4 bg-[#EEF1F4] rounded w-2/3" />
                  <div className="h-3 bg-[#EEF1F4] rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#DDE2E7] border border-[#DDE2E7] rounded-xl overflow-hidden">
              {LAUNCH_CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={onAuth}
                  className="text-left p-5 bg-[#F8F9FA] hover:bg-white transition-colors group"
                >
                  <p className="font-display text-[15px] font-bold text-[#141619] group-hover:text-[#DC2626] transition-colors mb-1">
                    {cat.name}
                  </p>
                  <p className="text-[12.5px] text-[#596470] leading-relaxed">{cat.examples}</p>
                </button>
              ))}
            </div>

            <div className="bg-[#141619] text-white rounded-xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-display text-[18px] font-bold">Have working equipment or supplies sitting idle?</p>
                <p className="text-[13.5px] text-zinc-400 mt-0.5">
                  Publish your first lot free and connect directly with a local school, nonprofit, or learner.
                </p>
              </div>
              <button
                type="button"
                onClick={onAuth}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-[#EEF1F4] text-[#141619] font-semibold px-5 py-2.5 rounded-lg text-[13.5px] shrink-0 transition-colors"
              >
                <IconPlus /> Publish First Listing
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((listing) => {
              const catStyle = CATEGORY_COLORS[listing.category] || CATEGORY_COLORS.Other;
              const imgUrl = parseListingImages(listing)[0] || null;
              return (
                <article
                  key={listing.id}
                  onClick={() => onSelectListing?.(listing)}
                  className="group bg-white border border-[#DDE2E7] hover:border-[#141619] rounded-xl overflow-hidden flex flex-col cursor-pointer transition-colors"
                >
                  <div className="relative w-full h-48 bg-[#EEF1F4] overflow-hidden">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={listing.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#94A3B8]">
                        <IconBox className="w-9 h-9" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded border ${catStyle}`}>
                        {listing.category || 'Other'}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="font-display text-[16px] font-bold text-[#141619] group-hover:text-[#DC2626] transition-colors leading-snug">
                        {listing.title}
                      </h3>
                      {listing.created_at && (
                        <span className="text-[11px] text-[#596470] shrink-0 mt-0.5">
                          {timeAgo(listing.created_at)}
                        </span>
                      )}
                    </div>

                    {listing.description && (
                      <p className="text-[13px] text-[#596470] leading-relaxed line-clamp-2 mb-3.5">
                        {listing.description}
                      </p>
                    )}

                    <div className="mt-auto pt-3 border-t border-[#EEF1F4] flex items-center justify-between gap-2 text-[12px] text-[#596470]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <IconMapPin />
                        {[listing.location, listing.country].filter(Boolean).join(', ') || 'Location in details'}
                      </span>
                      <span className="font-mono text-[11.5px] font-semibold text-[#141619] tabular-nums shrink-0">
                        {listing.quantity ? `${listing.quantity} units` : '1 lot'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
