import { useEffect, useMemo, useState } from 'react';
import { fetchListingPreview } from '../../lib/api';
import { CATEGORIES, CATEGORY_COLORS } from '../../lib/constants';
import { parseListingImages, timeAgo } from '../../lib/format';
import {
  CategoryIcon,
  IconArrow,
  IconBox,
  IconHeart,
  IconMapPin,
  IconPlus,
} from '../../components/Icons';

const LAUNCH_CATEGORIES = [
  {
    name: 'Technology',
    examples: 'Laptops, monitors, keyboards, projectors, networking gear',
    iconBg: 'bg-sky-100 text-sky-800',
    ring: 'hover:border-sky-300',
    activeRing: 'border-sky-600 ring-2 ring-sky-200 bg-white',
  },
  {
    name: 'Furniture',
    examples: 'Desks, classroom chairs, shelving, tables, storage cabinets',
    iconBg: 'bg-amber-100 text-amber-800',
    ring: 'hover:border-amber-300',
    activeRing: 'border-amber-600 ring-2 ring-amber-200 bg-white',
  },
  {
    name: 'Educational Materials',
    examples: 'Calculators, whiteboards, notebooks, art & classroom kits',
    iconBg: 'bg-emerald-100 text-emerald-800',
    ring: 'hover:border-emerald-300',
    activeRing: 'border-emerald-600 ring-2 ring-emerald-200 bg-white',
  },
  {
    name: 'Books & Media',
    examples: 'Textbooks, library collections, study guides, instruments',
    iconBg: 'bg-indigo-100 text-indigo-800',
    ring: 'hover:border-indigo-300',
    activeRing: 'border-indigo-600 ring-2 ring-indigo-200 bg-white',
  },
  {
    name: 'Office Supplies',
    examples: 'Printers, paper reams, binders, organizers, stationery',
    iconBg: 'bg-teal-100 text-teal-800',
    ring: 'hover:border-teal-300',
    activeRing: 'border-teal-600 ring-2 ring-teal-200 bg-white',
  },
  {
    name: 'Clothing & Textiles',
    examples: 'Clean winter coats, backpacks, uniforms, everyday apparel',
    iconBg: 'bg-rose-100 text-rose-800',
    ring: 'hover:border-rose-300',
    activeRing: 'border-rose-600 ring-2 ring-rose-200 bg-white',
  },
  {
    name: 'Tools & Hardware',
    examples: 'Non-hazardous hand tools, workbenches, lighting, storage bins',
    iconBg: 'bg-orange-100 text-orange-800',
    ring: 'hover:border-orange-300',
    activeRing: 'border-orange-600 ring-2 ring-orange-200 bg-white',
  },
  {
    name: 'Other',
    examples: 'Safe, durable everyday goods ready for immediate reuse',
    iconBg: 'bg-stone-200 text-stone-700',
    ring: 'hover:border-stone-400',
    activeRing: 'border-stone-600 ring-2 ring-stone-200 bg-white',
  },
];

export default function LandingListingPreview({ onAuth, onSelectListing }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedGuideCategory, setSelectedGuideCategory] = useState(null);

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
    <section id="catalog-preview" className="py-20 bg-[#F6F7F4] border-b border-[#DCE3DF] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#0B4F3F] mb-1.5">
              {listings.length > 0 ? 'Live catalog' : 'Supported categories'}
            </p>
            <h2 className="font-display text-[30px] sm:text-[36px] font-bold text-[#10201B] tracking-[-0.025em] mb-2">
              {listings.length > 0 ? 'Available surplus right now' : 'What moves through Eqovely'}
            </h2>
            <p className="text-[15px] text-[#465B54] max-w-xl leading-relaxed">
              {listings.length > 0
                ? 'Browse real items posted by donors. Sign in free to like, bookmark, message the donor, or reserve an item with a 6-digit pickup code.'
                : 'Our catalog is open for founding donors and verified schools. Pick a category below or publish surplus gear in two minutes.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onAuth}
            className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#0B4F3F] hover:text-[#083A2E] transition-colors shrink-0"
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
                className={`text-[12.5px] font-semibold px-3.5 py-1.5 rounded-lg border transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#0B4F3F] text-white border-[#0B4F3F]'
                    : 'bg-white text-[#465B54] border-[#DCE3DF] hover:border-[#0B4F3F] hover:text-[#0B4F3F]'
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
              <div key={i} className="bg-white border border-[#DCE3DF] rounded-2xl overflow-hidden animate-pulse">
                <div className="w-full h-44 bg-[#EDF2EF]" />
                <div className="p-5 space-y-2.5">
                  <div className="h-4 bg-[#EDF2EF] rounded w-2/3" />
                  <div className="h-3 bg-[#EDF2EF] rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LAUNCH_CATEGORIES.map((cat) => {
                const isSelected = selectedGuideCategory?.name === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedGuideCategory((prev) => (prev?.name === cat.name ? null : cat))
                    }
                    className={`text-left p-5 rounded-2xl border transition-all duration-150 ${
                      isSelected
                        ? cat.activeRing
                        : `bg-white border-[#DCE3DF] ${cat.ring} hover:-translate-y-0.5 hover:shadow-sm`
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3.5 ${cat.iconBg}`}>
                      <CategoryIcon category={cat.name} className="w-5 h-5" />
                    </div>
                    <p className="font-display text-[15.5px] font-bold text-[#10201B] mb-1">
                      {cat.name}
                    </p>
                    <p className="text-[12.5px] text-[#465B54] leading-relaxed">{cat.examples}</p>
                  </button>
                );
              })}
            </div>

            <div className="bg-gradient-to-r from-[#0B4F3F] to-[#116450] text-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div>
                <p className="font-display text-[19px] font-bold">
                  {selectedGuideCategory
                    ? `Have ${selectedGuideCategory.name.toLowerCase()} to share or request?`
                    : 'Have working equipment or supplies sitting idle?'}
                </p>
                <p className="text-[13.5px] text-[#CDE3DB] mt-0.5">
                  {selectedGuideCategory
                    ? `Examples: ${selectedGuideCategory.examples}. Publish or claim completely free.`
                    : 'Publish your first lot free and connect directly with a local school, nonprofit, or learner.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onAuth}
                className="inline-flex items-center justify-center gap-2 bg-[#F59E0B] hover:bg-[#D97706] text-[#10201B] font-semibold px-5 py-3 rounded-xl text-[13.5px] shrink-0 transition-colors"
              >
                <IconPlus /> {selectedGuideCategory ? `Post in ${selectedGuideCategory.name}` : 'Publish First Listing'}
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
                  className="group bg-white border border-[#DCE3DF] hover:border-[#0B4F3F] hover:shadow-md rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all"
                >
                  <div className="relative w-full h-48 bg-[#EDF2EF] overflow-hidden">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={listing.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8FA59D]">
                        <IconBox className="w-9 h-9" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border shadow-xs ${catStyle}`}>
                        {listing.category || 'Other'}
                      </span>
                    </div>
                    {(listing.likes_count || 0) > 0 && (
                      <div className="absolute top-3 right-3 inline-flex items-center gap-1 bg-white/95 text-rose-600 text-[11px] font-semibold px-2 py-0.5 rounded-full shadow-xs">
                        <IconHeart filled className="w-3 h-3" />
                        <span className="tabular-nums">{listing.likes_count}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="font-display text-[16px] font-bold text-[#10201B] group-hover:text-[#0B4F3F] transition-colors leading-snug">
                        {listing.title}
                      </h3>
                      {listing.created_at && (
                        <span className="text-[11px] text-[#465B54] shrink-0 mt-0.5">
                          {timeAgo(listing.created_at)}
                        </span>
                      )}
                    </div>

                    {listing.description && (
                      <p className="text-[13px] text-[#465B54] leading-relaxed line-clamp-2 mb-3.5">
                        {listing.description}
                      </p>
                    )}

                    <div className="mt-auto pt-3 border-t border-[#EDF2EF] flex items-center justify-between gap-2 text-[12px] text-[#465B54]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <IconMapPin />
                        {[listing.location, listing.country].filter(Boolean).join(', ') || 'Location in details'}
                      </span>
                      <span className="font-mono text-[11.5px] font-semibold text-[#0B4F3F] tabular-nums shrink-0">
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
