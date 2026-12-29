import { useEffect, useState } from 'react';
import { fetchListingPreview } from '../../lib/api';
import { CATEGORY_COLORS } from '../../lib/constants';
import { parseListingImages } from '../../lib/format';
import { IconArrow, IconBox, IconLock } from '../../components/Icons';

export default function LandingListingPreview({ onAuth }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchListingPreview(3)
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

  const cards =
    listings.length > 0
      ? listings
      : [
          { id: 'p1', category: 'Technology', location: 'Global' },
          { id: 'p2', category: 'Educational Materials', location: 'Global' },
          { id: 'p3', category: 'Medical Supplies', location: 'Global' },
        ];

  return (
    <section className="py-20 bg-slate-50 border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 rounded-full px-4 py-1.5 mb-5">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[12px] font-semibold text-green-700 tracking-widest uppercase">
              Live right now
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 mb-3 tracking-tight">
            Items waiting to be claimed.
          </h2>
          <p className="text-slate-500 text-[15px] max-w-md mx-auto leading-relaxed">
            Sign in for free to view full details, message donors, and claim surplus resources.
          </p>
        </div>

        <div className="relative">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {loading
              ? [1, 2, 3].map((i) => (
                  <div key={i} className="bg-white border border-slate-100 rounded-2xl overflow-hidden animate-pulse">
                    <div className="w-full h-44 bg-slate-200" />
                    <div className="p-5 space-y-3">
                      <div className="h-4 bg-slate-200 rounded-full w-3/4" />
                      <div className="h-3 bg-slate-100 rounded-full w-1/2" />
                    </div>
                  </div>
                ))
              : cards.map((listing) => {
                  const catStyle = CATEGORY_COLORS[listing.category] || CATEGORY_COLORS.Other;
                  const imgUrl = parseListingImages(listing)[0] || null;
                  return (
                    <div
                      key={listing.id}
                      className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm select-none"
                    >
                      <div className="relative w-full h-44 bg-slate-100 overflow-hidden">
                        {imgUrl ? (
                          <img src={imgUrl} alt="" className="w-full h-full object-cover blur-sm scale-110" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-300">
                            <IconBox className="w-10 h-10" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                          <div className="flex flex-col items-center gap-1 text-slate-600">
                            <IconLock className="w-5 h-5" />
                            <span className="text-[11px] font-semibold">Sign in to view</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-4">
                        <span className={`inline-flex text-[11px] font-semibold px-2.5 py-1 rounded-full ring-1 mb-2.5 ${catStyle}`}>
                          {listing.category || 'Other'}
                        </span>
                        <div className="h-4 bg-slate-200 rounded-full w-3/4 mb-1.5 blur-[2px]" />
                        <div className="h-3 bg-slate-100 rounded-full w-1/2 blur-[2px]" />
                      </div>
                    </div>
                  );
                })}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-50 via-slate-50/75 to-transparent pointer-events-none" />
        </div>

        <div className="mt-8 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={onAuth}
            className="group flex items-center gap-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-10 py-4 rounded-2xl transition-all shadow-xl hover:-translate-y-0.5 text-[15px]"
          >
            Join free and browse everything
            <span className="group-hover:translate-x-1 transition-transform">
              <IconArrow />
            </span>
          </button>
          <div className="flex flex-wrap justify-center items-center gap-4 text-[12px] text-slate-500">
            <span>✓ Free forever</span>
            <span>✓ No credit card</span>
            <span>✓ Server-verified PIN handoffs</span>
          </div>
        </div>
      </div>
    </section>
  );
}
