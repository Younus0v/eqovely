import { useEffect, useState } from 'react';
import { fetchPlatformImpactStats } from '../../lib/api';

export default function ImpactSection() {
  const [live, setLive] = useState({
    totalListings: 0,
    availableCount: 0,
    transferredCount: 0,
    activeRegions: 0,
    categoryBreakdown: {},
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

  const cells = [
    { label: 'Available now', value: live.availableCount, sub: 'Ready to claim' },
    { label: 'Verified transfers', value: live.transferredCount, sub: 'Confirmed via 6-digit PIN' },
    { label: 'Total posted', value: live.totalListings, sub: 'Listed on Eqovely' },
    { label: 'Active regions', value: live.activeRegions, sub: 'Regions represented live' },
  ];

  const categories = Object.entries(live.categoryBreakdown || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <section id="impact" className="py-20 bg-[#F8F9FA] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-[30px] sm:text-[36px] font-bold text-[#141619] tracking-[-0.025em] mb-2">
              Live database ledger
            </h2>
            <p className="text-[15px] text-[#596470] max-w-xl leading-relaxed">
              Calculated directly from active database records — never inflated, never mocked.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 text-[12px] font-mono text-[#596470]">
            <span className="w-2 h-2 rounded-full bg-[#15803D]" aria-hidden="true" />
            Synced with live database
          </span>
        </div>

        <div className="bg-white border border-[#DDE2E7] rounded-xl overflow-hidden grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 divide-x divide-[#DDE2E7]">
          {cells.map(({ label, value, sub }) => (
            <div key={label} className="p-6">
              {loading ? (
                <div className="h-9 w-16 bg-[#EEF1F4] rounded animate-pulse mb-2" />
              ) : (
                <div className="font-display text-[34px] font-extrabold text-[#141619] tracking-tight tabular-nums">
                  {value.toLocaleString()}
                </div>
              )}
              <div className="text-[13.5px] font-semibold text-[#141619] mt-1">{label}</div>
              <div className="text-[12px] text-[#596470] mt-0.5">{sub}</div>
            </div>
          ))}
        </div>

        {!loading && categories.length > 0 && live.totalListings > 0 && (
          <div className="mt-5 bg-white border border-[#DDE2E7] rounded-xl p-5">
            <p className="text-[12.5px] font-semibold text-[#141619] mb-3">Listings by category</p>
            <div className="space-y-2.5">
              {categories.map(([cat, count]) => {
                const pct = Math.max(6, Math.round((count / live.totalListings) * 100));
                return (
                  <div key={cat} className="flex items-center gap-3 text-[12.5px]">
                    <span className="w-40 text-[#596470] truncate shrink-0">{cat}</span>
                    <div className="flex-1 h-2 bg-[#EEF1F4] rounded-full overflow-hidden">
                      <div className="h-full bg-[#141619] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-[#141619] tabular-nums w-8 text-right">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
