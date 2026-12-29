import { useEffect, useState } from 'react';
import { fetchPlatformImpactStats } from '../../lib/api';

export default function ImpactSection() {
  const [live, setLive] = useState({
    totalListings: 0,
    availableCount: 0,
    transferredCount: 0,
    activeRegions: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPlatformImpactStats()
      .then((stats) => {
        if (active) setLive(stats);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: 'Active Listings', value: live.availableCount, sub: 'available to claim now', color: 'text-blue-600' },
    { label: 'Verified Transfers', value: live.transferredCount, sub: 'confirmed via 6-digit PIN', color: 'text-green-600' },
    { label: 'Total Listings Posted', value: live.totalListings, sub: 'shared on Eqovely', color: 'text-amber-600' },
    { label: 'Active Regions', value: live.activeRegions, sub: 'regions represented live', color: 'text-violet-600' },
  ];

  return (
    <section id="impact" className="py-24 bg-slate-50 border-t border-slate-100 scroll-mt-16">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-14">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[12px] font-semibold text-green-700 uppercase tracking-widest">
              Live Platform Impact
            </span>
          </div>
          <h2 className="text-4xl font-bold text-slate-900 tracking-tight mb-4">
            Transparent, Verified Numbers.
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto text-[15px] leading-relaxed">
            Every metric below is calculated live from our database — no inflated counts, no mock data.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {cards.map(({ label, value, sub, color }) => (
            <div key={label} className="bg-white border border-slate-100 rounded-2xl p-6 text-center shadow-sm">
              {loading ? (
                <div className="h-9 w-16 mx-auto bg-slate-200 rounded-lg animate-pulse mb-2" />
              ) : (
                <div className={`text-3xl font-extrabold tracking-tight ${color}`}>
                  {value.toLocaleString()}
                </div>
              )}
              <div className="text-[13px] font-semibold text-slate-700 mt-1">{label}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
