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
      const wasteDiverted = allCompleted.reduce(
        (sum, l) => sum + (EWASTE_WEIGHTS[l.category] || 3) * (l.quantity || 1),
        0
      );

      setStats({
        posted: owned.length,
        transferred: donorTransferred.length,
        available: owned.filter((l) => l.status === 'available').length,
        claimed: claimed.length,
        receivedTransferred: recipientTransferred.length,
        wasteDiverted,
      });
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load, refreshTrigger]);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-[22px] font-bold text-slate-900">My Impact</h1>
        <button
          type="button"
          onClick={load}
          className="text-[12px] text-blue-600 hover:underline font-semibold"
        >
          Refresh
        </button>
      </div>
      <p className="text-[13px] text-slate-500 mb-6">
        Your verified contribution to bridging the resource gap.
      </p>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-slate-100 rounded-2xl p-6 animate-pulse h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          {isDonor && (
            <>
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-center">
                <p className="text-[34px] font-black text-blue-600">{stats.posted}</p>
                <p className="text-[12px] font-semibold text-slate-600 mt-1">Items Posted</p>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-center">
                <p className="text-[34px] font-black text-green-600">{stats.transferred}</p>
                <p className="text-[12px] font-semibold text-slate-600 mt-1">Verified Transfers</p>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-center">
                <p className="text-[34px] font-black text-amber-500">{stats.available}</p>
                <p className="text-[12px] font-semibold text-slate-600 mt-1">Still Available</p>
              </div>
            </>
          )}
          {isRecipient && (
            <>
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-center">
                <p className="text-[34px] font-black text-blue-600">{stats.claimed}</p>
                <p className="text-[12px] font-semibold text-slate-600 mt-1">Items Claimed</p>
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-center">
                <p className="text-[34px] font-black text-green-600">{stats.receivedTransferred}</p>
                <p className="text-[12px] font-semibold text-slate-600 mt-1">Transfers Completed</p>
              </div>
            </>
          )}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm text-center">
            <p className="text-[34px] font-black text-violet-600">
              {stats.wasteDiverted.toLocaleString()} <span className="text-[16px]">lbs</span>
            </p>
            <p className="text-[12px] font-semibold text-slate-600 mt-1">Est. Waste Diverted</p>
          </div>
        </div>
      )}

      {isDonor && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <IconAward className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[14px] font-bold text-blue-900">
              {stats.transferred >= 3 ? 'Trusted Donor Badge Unlocked!' : 'Trusted Donor Progress'}
            </p>
            <p className="text-[12px] text-blue-700 mt-0.5">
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
