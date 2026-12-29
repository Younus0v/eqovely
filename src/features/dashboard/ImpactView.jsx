import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { EWASTE_WEIGHTS } from '../../lib/constants';
import { IconAward } from '../../components/Icons';

export default function ImpactView({ user, isDonor, isRecipient, refreshTrigger }) {
  const [stats, setStats] = useState({
    posted: 0,
    transferred: 0,
    available: 0,
    claimed: 0,
    receivedTransferred: 0,
    wasteDiverted: 0,
    byCategory: [],
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [ownedRes, claimedRes] = await Promise.all([
        supabase
          .from('listings')
          .select('id,status,category,quantity')
          .eq('owner_id', user.id),
        supabase
          .from('listings')
          .select('id,status,category,quantity')
          .eq('claimer_id', user.id),
      ]);

      const owned = ownedRes.data || [];
      const claimed = claimedRes.data || [];
      const donorTransferred = owned.filter((l) => l.status === 'transferred');
      const recipientTransferred = claimed.filter((l) => l.status === 'transferred');
      const allCompleted = [...donorTransferred, ...recipientTransferred];
      const allTouched = [...owned, ...claimed];

      const wasteDiverted = allCompleted.reduce(
        (sum, l) => sum + (EWASTE_WEIGHTS[l.category] || 3) * (l.quantity || 1),
        0
      );

      const catMap = {};
      for (const item of allTouched) {
        const key = item.category || 'Other';
        catMap[key] = (catMap[key] || 0) + (item.quantity || 1);
      }
      const byCategory = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

      setStats({
        posted: owned.length,
        transferred: donorTransferred.length,
        available: owned.filter((l) => l.status === 'available').length,
        claimed: claimed.length,
        receivedTransferred: recipientTransferred.length,
        wasteDiverted,
        byCategory,
      });
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load, refreshTrigger]);

  const maxCatQty = stats.byCategory[0]?.[1] || 1;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-display text-[22px] font-bold text-[#141619]">My Impact</h1>
        <button
          type="button"
          onClick={load}
          className="text-[12.5px] text-[#141619] hover:text-[#DC2626] underline font-semibold"
        >
          Refresh
        </button>
      </div>
      <p className="text-[13px] text-[#596470] mb-6">
        Verified record of your surplus redistribution activity.
      </p>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#DDE2E7] rounded-xl p-6 animate-pulse h-24" />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#DDE2E7] rounded-xl overflow-hidden grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#DDE2E7] mb-6">
          {isDonor && (
            <>
              <div className="p-5">
                <p className="font-display text-[30px] font-extrabold text-[#141619] tabular-nums">{stats.posted}</p>
                <p className="text-[12.5px] font-semibold text-[#596470] mt-0.5">Items Posted</p>
              </div>
              <div className="p-5">
                <p className="font-display text-[30px] font-extrabold text-[#15803D] tabular-nums">{stats.transferred}</p>
                <p className="text-[12.5px] font-semibold text-[#596470] mt-0.5">Verified Transfers</p>
              </div>
              <div className="p-5">
                <p className="font-display text-[30px] font-extrabold text-[#B45309] tabular-nums">{stats.available}</p>
                <p className="text-[12.5px] font-semibold text-[#596470] mt-0.5">Still Available</p>
              </div>
            </>
          )}
          {isRecipient && (
            <>
              <div className="p-5">
                <p className="font-display text-[30px] font-extrabold text-[#141619] tabular-nums">{stats.claimed}</p>
                <p className="text-[12.5px] font-semibold text-[#596470] mt-0.5">Items Claimed</p>
              </div>
              <div className="p-5">
                <p className="font-display text-[30px] font-extrabold text-[#15803D] tabular-nums">{stats.receivedTransferred}</p>
                <p className="text-[12.5px] font-semibold text-[#596470] mt-0.5">Transfers Completed</p>
              </div>
            </>
          )}
          <div className="p-5">
            <p className="font-display text-[30px] font-extrabold text-[#141619] tabular-nums">
              {stats.wasteDiverted.toLocaleString()}{' '}
              <span className="text-[14px] font-mono font-semibold text-[#596470]">lbs</span>
            </p>
            <p className="text-[12.5px] font-semibold text-[#596470] mt-0.5">Est. Diverted</p>
          </div>
        </div>
      )}

      {!loading && stats.byCategory.length > 0 && (
        <div className="bg-white border border-[#DDE2E7] rounded-xl p-6 mb-6">
          <h2 className="font-display text-[15px] font-bold text-[#141619] mb-4">
            Units by category
          </h2>
          <div className="space-y-3">
            {stats.byCategory.map(([cat, qty]) => {
              const width = Math.max(8, Math.round((qty / maxCatQty) * 100));
              return (
                <div key={cat} className="flex items-center gap-3 text-[13px]">
                  <span className="w-40 text-[#596470] truncate shrink-0">{cat}</span>
                  <div className="flex-1 h-2.5 bg-[#EEF1F4] rounded-full overflow-hidden">
                    <div className="h-full bg-[#141619] rounded-full" style={{ width: `${width}%` }} />
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-[#141619] tabular-nums w-12 text-right">
                    {qty}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isDonor && (
        <div className="bg-white border border-[#DDE2E7] rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-[#141619] text-white flex items-center justify-center shrink-0">
            <IconAward className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[14px] font-bold text-[#141619]">
              {stats.transferred >= 3 ? 'Trusted Donor Badge Unlocked' : 'Trusted Donor Progress'}
            </p>
            <p className="text-[12.5px] text-[#596470] mt-0.5">
              {stats.transferred >= 3
                ? `You have completed ${stats.transferred} server-verified transfers. Your listings display the Trusted Donor badge.`
                : `Complete ${Math.max(0, 3 - stats.transferred)} more verified transfer${3 - stats.transferred === 1 ? '' : 's'} to earn the Trusted Donor badge.`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
