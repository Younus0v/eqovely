import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAdminModerationData,
  moderateListing,
  setInstitutionVerified,
} from '../../lib/api';
import { downloadImpactReport, timeAgo } from '../../lib/format';
import { EWASTE_WEIGHTS, STATUS_BADGE, STATUS_LABEL } from '../../lib/constants';
import { IconCheck, IconDownload, IconFlag, IconLoader, IconLock, IconShield } from '../../components/Icons';
import { useToast } from '../../contexts/ToastContext';

export default function AdminModerationView({ isAdmin }) {
  const [data, setData] = useState({ listings: [], flags: [], profiles: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('impact'); // impact | flagged | institutions | all
  const [busyId, setBusyId] = useState(null);
  const showToast = useToast();

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await fetchAdminModerationData();
      setData(res);
    } catch (err) {
      showToast(err.message || 'Could not load admin console.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const flaggedListings = useMemo(
    () =>
      data.listings.filter(
        (l) => (l.flags || 0) > 0 || l.moderation_status !== 'approved'
      ),
    [data.listings]
  );

  const institutions = useMemo(
    () =>
      data.profiles.filter(
        (p) => p.account_type === 'School/Non-Profit Recipient'
      ),
    [data.profiles]
  );

  // Private admin-only impact metrics
  const privateStats = useMemo(() => {
    const activeRows = data.listings.filter((l) => l.moderation_status !== 'removed');
    const available = activeRows.filter((l) => l.status === 'available');
    const pending = activeRows.filter((l) => l.status === 'pending' || l.status === 'claimed');
    const transferred = activeRows.filter((l) => l.status === 'transferred');
    const unitsTransferred = transferred.reduce((sum, l) => sum + (l.quantity || 1), 0);
    const wasteDiverted = transferred.reduce(
      (sum, l) => sum + (EWASTE_WEIGHTS[l.category] || 3) * (l.quantity || 1),
      0
    );

    const catMap = {};
    const regMap = {};
    for (const l of activeRows) {
      const cat = l.category || 'Other';
      catMap[cat] = (catMap[cat] || 0) + 1;
      const reg = l.region_country || l.owner_region || l.country || 'Unspecified';
      regMap[reg] = (regMap[reg] || 0) + 1;
    }

    return {
      totalListings: activeRows.length,
      availableCount: available.length,
      pendingCount: pending.length,
      transferredCount: transferred.length,
      unitsTransferred,
      wasteDiverted,
      donorsCount: data.profiles.filter((p) => (p.account_type || '').includes('Donor')).length,
      recipientsCount: data.profiles.filter((p) => (p.account_type || '').includes('Recipient')).length,
      byCategory: Object.entries(catMap).sort((a, b) => b[1] - a[1]),
      byRegion: Object.entries(regMap).sort((a, b) => b[1] - a[1]).slice(0, 8),
    };
  }, [data.listings, data.profiles]);

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-[14px] font-bold text-red-900">Administrator Access Required</p>
        <p className="text-[12.5px] text-red-700 mt-1">
          Private analytics and moderation controls are enforced server-side via JWT role checks.
        </p>
      </div>
    );
  }

  const handleModeration = async (listingId, status, note = '') => {
    setBusyId(listingId);
    try {
      const updated = await moderateListing(listingId, status, note);
      setData((prev) => ({
        ...prev,
        listings: prev.listings.map((l) => (l.id === listingId ? updated : l)),
      }));
      showToast(`Listing marked as ${status}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Moderation update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyInstitution = async (profileId, nextVerified) => {
    setBusyId(profileId);
    try {
      await setInstitutionVerified(profileId, nextVerified);
      setData((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === profileId ? { ...p, is_verified: nextVerified } : p
        ),
      }));
      showToast(
        nextVerified ? 'Institution marked as verified.' : 'Verification revoked.',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not update verification.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const maxCat = privateStats.byCategory[0]?.[1] || 1;
  const maxReg = privateStats.byRegion[0]?.[1] || 1;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#141619] text-white flex items-center justify-center">
              <IconShield />
            </span>
            <h1 className="font-display text-[22px] font-bold text-[#141619]">Admin Console</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#EEF1F4] text-[#141619] px-2 py-0.5 rounded">
              <IconLock className="w-3 h-3 text-[#DC2626]" /> Private
            </span>
          </div>
          <p className="text-[13px] text-[#596470] mt-1">
            Private platform impact metrics, reported listings moderation, and institutional verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadImpactReport(data.listings)}
            className="flex items-center gap-1.5 text-[12.5px] font-semibold bg-[#141619] hover:bg-[#272B30] text-white px-4 py-2 rounded-lg"
          >
            <IconDownload /> Export Report
          </button>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="text-[12.5px] font-semibold text-[#141619] hover:bg-[#EEF1F4] bg-white border border-[#DDE2E7] px-3.5 py-2 rounded-lg flex items-center gap-1.5"
          >
            {loading && <IconLoader />} Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#DDE2E7] pb-2.5" role="tablist">
        {[
          { id: 'impact', label: 'Private Impact' },
          { id: 'flagged', label: `Flagged Queue (${flaggedListings.length})` },
          { id: 'institutions', label: `Institutions (${institutions.length})` },
          { id: 'all', label: `All Listings (${data.listings.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#141619] text-white'
                : 'text-[#596470] hover:bg-[#EEF1F4] hover:text-[#141619]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12 text-[#596470]">
          <IconLoader className="w-6 h-6" />
        </div>
      ) : tab === 'impact' ? (
        <div className="space-y-5">
          {/* Private headline ledger */}
          <div className="bg-white border border-[#DDE2E7] rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#DDE2E7]">
            {[
              { label: 'Total Listings', value: privateStats.totalListings, sub: `${privateStats.availableCount} available · ${privateStats.pendingCount} pending` },
              { label: 'Verified Transfers', value: privateStats.transferredCount, sub: `${privateStats.unitsTransferred.toLocaleString()} units moved`, accent: 'text-[#15803D]' },
              { label: 'Est. Waste Diverted', value: `${privateStats.wasteDiverted.toLocaleString()} lbs`, sub: 'From PIN-verified transfers' },
              { label: 'Registered Accounts', value: data.profiles.length, sub: `${privateStats.donorsCount} donors · ${privateStats.recipientsCount} recipients` },
            ].map((m) => (
              <div key={m.label} className="p-5">
                <p className={`font-display text-[28px] font-extrabold tabular-nums ${m.accent || 'text-[#141619]'}`}>
                  {m.value}
                </p>
                <p className="text-[13px] font-semibold text-[#141619] mt-0.5">{m.label}</p>
                <p className="text-[11.5px] text-[#596470] mt-0.5">{m.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white border border-[#DDE2E7] rounded-xl p-5">
              <h2 className="font-display text-[15px] font-bold text-[#141619] mb-4">
                Listings by category
              </h2>
              {privateStats.byCategory.length === 0 ? (
                <p className="text-[13px] text-[#596470]">No listings recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {privateStats.byCategory.map(([cat, count]) => (
                    <div key={cat} className="flex items-center gap-3 text-[12.5px]">
                      <span className="w-36 text-[#596470] truncate shrink-0">{cat}</span>
                      <div className="flex-1 h-2 bg-[#EEF1F4] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#141619] rounded-full"
                          style={{ width: `${Math.max(8, Math.round((count / maxCat) * 100))}%` }}
                        />
                      </div>
                      <span className="font-mono text-[12px] font-semibold text-[#141619] tabular-nums w-8 text-right">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#DDE2E7] rounded-xl p-5">
              <h2 className="font-display text-[15px] font-bold text-[#141619] mb-4">
                Activity by region
              </h2>
              {privateStats.byRegion.length === 0 ? (
                <p className="text-[13px] text-[#596470]">No regional activity recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {privateStats.byRegion.map(([reg, count]) => (
                    <div key={reg} className="flex items-center gap-3 text-[12.5px]">
                      <span className="w-36 text-[#596470] truncate shrink-0">{reg}</span>
                      <div className="flex-1 h-2 bg-[#EEF1F4] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#DC2626] rounded-full"
                          style={{ width: `${Math.max(8, Math.round((count / maxReg) * 100))}%` }}
                        />
                      </div>
                      <span className="font-mono text-[12px] font-semibold text-[#141619] tabular-nums w-8 text-right">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : tab === 'institutions' ? (
        institutions.length === 0 ? (
          <p className="text-[13px] text-[#596470] text-center py-12 bg-white rounded-xl border border-[#DDE2E7]">
            No School/Non-Profit Recipient accounts registered yet.
          </p>
        ) : (
          <div className="space-y-3">
            {institutions.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#DDE2E7] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-[14px] font-bold text-[#141619]">
                      {p.org_name || p.username}
                    </p>
                    {p.is_verified ? (
                      <span className="text-[11px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded">
                        Verified
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold bg-amber-50 border border-amber-200 text-amber-900 px-2 py-0.5 rounded">
                        Pending Review
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#596470]">
                    @{p.username} · {p.email || 'No email'} · {p.region || 'No region'}
                  </p>
                  <p className="text-[12px] text-[#374151]">
                    Domain: <strong>{p.institution_domain || '—'}</strong> · Tax ID:{' '}
                    <strong className="font-mono">{p.tax_id || '—'}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() => handleVerifyInstitution(p.id, !p.is_verified)}
                  className={`px-4 py-2 rounded-lg text-[12.5px] font-semibold shrink-0 transition-colors ${
                    p.is_verified
                      ? 'border border-red-200 text-red-700 hover:bg-red-50'
                      : 'bg-[#15803D] hover:bg-emerald-800 text-white'
                  }`}
                >
                  {p.is_verified ? 'Revoke Badge' : 'Approve & Verify'}
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-3">
          {(tab === 'flagged' ? flaggedListings : data.listings).length === 0 ? (
            <p className="text-[13px] text-[#596470] text-center py-12 bg-white rounded-xl border border-[#DDE2E7]">
              {tab === 'flagged' ? 'No flagged listings — queue is clear.' : 'No listings found.'}
            </p>
          ) : (
            (tab === 'flagged' ? flaggedListings : data.listings).map((l) => (
              <div
                key={l.id}
                className="bg-white border border-[#DDE2E7] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[14px] font-bold text-[#141619]">{l.title}</p>
                    <span className={`text-[10.5px] font-semibold px-2 py-0.5 rounded ${STATUS_BADGE[l.status] || 'bg-[#EEF1F4] text-[#596470]'}`}>
                      {STATUS_LABEL[l.status] || l.status}
                    </span>
                    <span
                      className={`text-[10.5px] font-semibold px-2 py-0.5 rounded ${
                        l.moderation_status === 'removed'
                          ? 'bg-red-50 border border-red-200 text-red-700'
                          : l.moderation_status === 'flagged'
                          ? 'bg-amber-50 border border-amber-200 text-amber-900'
                          : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {l.moderation_status}
                    </span>
                    {(l.flags || 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626]">
                        <IconFlag /> {l.flags} report{l.flags === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#596470] mt-0.5">
                    {l.category} · {l.owner_org_name || l.owner_username || l.owner_id} · {timeAgo(l.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {l.moderation_status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyId === l.id}
                      onClick={() => handleModeration(l.id, 'approved', 'Approved by admin')}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#15803D] hover:bg-emerald-800 text-white"
                    >
                      <IconCheck className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {l.moderation_status !== 'removed' && (
                    <button
                      type="button"
                      disabled={busyId === l.id}
                      onClick={() => handleModeration(l.id, 'removed', 'Removed for policy violation')}
                      className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
