import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  clearClientErrors,
  fetchAdminModerationData,
  moderateListing,
  runAdminCleanupOrphanStorage,
  runAdminReleaseExpiredClaims,
  setInstitutionVerified,
} from '../../lib/api';
import { downloadImpactReport, timeAgo } from '../../lib/format';
import { STATUS_BADGE, STATUS_LABEL } from '../../lib/constants';
import {
  IconCheck,
  IconDownload,
  IconFlag,
  IconLoader,
  IconLock,
  IconSearch,
  IconShield,
  IconTrash,
} from '../../components/Icons';
import { useToast } from '../../contexts/ToastContext';

export default function AdminModerationView({ isAdmin, onRefresh }) {
  const [data, setData] = useState({ listings: [], flags: [], profiles: [], errors: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('impact'); // impact | flagged | errors | users | institutions | all
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [maintBusy, setMaintBusy] = useState(null);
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

  const flagsByListing = useMemo(() => {
    const map = new Map();
    for (const f of data.flags) {
      if (!map.has(f.listing_id)) map.set(f.listing_id, []);
      map.get(f.listing_id).push(f);
    }
    return map;
  }, [data.flags]);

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

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.profiles;
    return data.profiles.filter(
      (p) =>
        (p.username || '').toLowerCase().includes(q) ||
        (p.org_name || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.region || '').toLowerCase().includes(q)
    );
  }, [data.profiles, search]);

  const filteredAllListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.listings;
    return data.listings.filter(
      (l) =>
        (l.title || '').toLowerCase().includes(q) ||
        (l.category || '').toLowerCase().includes(q) ||
        (l.owner_org_name || l.owner_username || '').toLowerCase().includes(q)
    );
  }, [data.listings, search]);

  const privateStats = useMemo(() => {
    const activeRows = data.listings.filter((l) => l.moderation_status !== 'removed');
    const available = activeRows.filter((l) => l.status === 'available');
    const pending = activeRows.filter((l) => l.status === 'pending' || l.status === 'claimed');
    const transferred = activeRows.filter((l) => l.status === 'transferred');
    const unitsTransferred = transferred.reduce((sum, l) => sum + (l.quantity || 1), 0);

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

  const handleModeration = async (listingId, status, note = '', currentStatus = null) => {
    setBusyId(listingId);
    try {
      const updated = await moderateListing(listingId, status, note, currentStatus);
      setData((prev) => ({
        ...prev,
        listings: prev.listings.map((l) => (l.id === listingId ? updated : l)),
      }));
      onRefresh?.();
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

  const handleReleaseExpired = async () => {
    setMaintBusy('expired');
    try {
      const res = await runAdminReleaseExpiredClaims();
      showToast(
        `Released ${res.released ?? 0} expired claim${res.released === 1 ? '' : 's'}.`,
        'success'
      );
      load();
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Could not run expiry check.', 'error');
    } finally {
      setMaintBusy(null);
    }
  };

  const handleCleanStorage = async () => {
    setMaintBusy('storage');
    try {
      const res = await runAdminCleanupOrphanStorage();
      showToast(
        `Removed ${res.total_removed ?? 0} unreferenced storage file${res.total_removed === 1 ? '' : 's'}.`,
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not clean orphaned storage.', 'error');
    } finally {
      setMaintBusy(null);
    }
  };

  const handleClearErrors = async () => {
    setMaintBusy('errors');
    try {
      await clearClientErrors();
      setData((prev) => ({ ...prev, errors: [] }));
      showToast('Client error logs cleared.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not clear error logs.', 'error');
    } finally {
      setMaintBusy(null);
    }
  };

  const maxCat = privateStats.byCategory[0]?.[1] || 1;
  const maxReg = privateStats.byRegion[0]?.[1] || 1;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center">
              <IconShield />
            </span>
            <h1 className="font-display text-[20px] font-bold text-[#111827]">Admin Console</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#F3F4F6] text-[#111827] border border-[#E5E7EB] px-2 py-0.5 rounded">
              <IconLock className="w-3 h-3 text-[#111827]" /> Private
            </span>
          </div>
          <p className="text-[13px] text-[#596470] mt-1">
            Private impact metrics, user oversight, institutional verification, moderation, and system maintenance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadImpactReport(data.listings)}
            className="flex items-center gap-1.5 text-[12.5px] font-semibold bg-[#111827] hover:bg-[#1F2937] text-white px-3.5 py-2 rounded-lg"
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
          { id: 'errors', label: `Error Logs (${(data.errors || []).length})` },
          { id: 'users', label: `Users (${data.profiles.length})` },
          { id: 'institutions', label: `Institutions (${institutions.length})` },
          { id: 'all', label: `All Listings (${data.listings.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id);
              setSearch('');
            }}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#111827] text-white'
                : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === 'users' || tab === 'all') && (
        <div className="relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#596470]">
            <IconSearch />
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === 'users'
                ? 'Search users by username, organization, email, or region…'
                : 'Search listings by title, category, or donor…'
            }
            className="w-full pl-10 pr-4 py-2.5 text-[13.5px] bg-white border border-[#DDE2E7] focus:border-[#141619] rounded-lg focus:outline-none text-[#141619]"
          />
        </div>
      )}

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
              { label: 'Verified Transfers', value: privateStats.transferredCount, sub: 'Confirmed via 6-digit PIN', accent: 'text-[#15803D]' },
              { label: 'Units Transferred', value: privateStats.unitsTransferred.toLocaleString(), sub: 'Total items handed off' },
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
                          className="h-full bg-[#111827] rounded-full"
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
                          className="h-full bg-[#111827] rounded-full"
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

          {/* System Maintenance Tools */}
          <div className="bg-white border border-[#DDE2E7] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#141619]">System Maintenance</h2>
              <p className="text-[12.5px] text-[#596470] mt-0.5">
                Expired 7-day claims auto-release hourly. You can also trigger manual expiry or remove unreferenced storage photos.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                disabled={Boolean(maintBusy)}
                onClick={handleReleaseExpired}
                className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#141619] bg-[#F8F9FA] hover:bg-[#EEF1F4] border border-[#DDE2E7] px-3.5 py-2 rounded-lg disabled:opacity-50"
              >
                {maintBusy === 'expired' ? <IconLoader /> : <IconCheck className="w-3.5 h-3.5" />}
                Release Expired Claims
              </button>
              <button
                type="button"
                disabled={Boolean(maintBusy)}
                onClick={handleCleanStorage}
                className="flex items-center gap-1.5 text-[12.5px] font-semibold text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 px-3.5 py-2 rounded-lg disabled:opacity-50"
              >
                {maintBusy === 'storage' ? <IconLoader /> : <IconTrash className="w-3.5 h-3.5" />}
                Clean Orphaned Storage
              </button>
            </div>
          </div>
        </div>
      ) : tab === 'errors' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 bg-white border border-[#DDE2E7] rounded-xl p-4">
            <div>
              <p className="text-[13.5px] font-bold text-[#111827]">Live Client Error Monitoring</p>
              <p className="text-[12px] text-[#6B7280]">
                Uncaught React crashes, JS runtime errors, and unhandled promise rejections (PII scrubbed, auto-pruned after 30 days).
              </p>
            </div>
            {(data.errors || []).length > 0 && (
              <button
                type="button"
                disabled={maintBusy === 'errors'}
                onClick={handleClearErrors}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 shrink-0"
              >
                <IconTrash className="w-3.5 h-3.5" /> Clear All
              </button>
            )}
          </div>
          {(data.errors || []).length === 0 ? (
            <p className="text-[13px] text-[#596470] text-center py-12 bg-white rounded-xl border border-[#DDE2E7]">
              No client errors recorded — everything is running smoothly.
            </p>
          ) : (
            <div className="space-y-2.5">
              {(data.errors || []).map((err) => (
                <div key={err.id} className="bg-white border border-[#DDE2E7] rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                      {err.source}
                    </span>
                    <span className="text-[11px] text-[#6B7280]">
                      {err.route || '/'} · {timeAgo(err.created_at)}
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold text-[#111827] break-words">{err.message}</p>
                  {err.stack && (
                    <pre className="text-[11px] font-mono bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-2.5 overflow-x-auto text-[#4B5563] max-h-32">
                      {err.stack}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'users' ? (
        filteredUsers.length === 0 ? (
          <p className="text-[13px] text-[#596470] text-center py-12 bg-white rounded-xl border border-[#DDE2E7]">
            No users match your search.
          </p>
        ) : (
          <div className="bg-white border border-[#DDE2E7] rounded-xl overflow-hidden divide-y divide-[#EEF1F4]">
            {filteredUsers.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[14px] font-bold text-[#141619]">
                      {p.org_name || p.username || 'Member'}
                    </p>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#EEF1F4] text-[#141619]">
                      {p.account_type || 'Member'}
                    </span>
                    {p.role === 'admin' && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#111827] text-white">
                        Admin
                      </span>
                    )}
                    {p.is_verified && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#596470] mt-0.5">
                    @{p.username} · {p.email || '—'} · {p.region || 'No region'} · Joined {timeAgo(p.created_at)}
                  </p>
                </div>
                <div className="text-[12px] font-mono text-[#596470] shrink-0 tabular-nums">
                  {p.transfers_completed || 0} transfers
                </div>
              </div>
            ))}
          </div>
        )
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
          {(tab === 'flagged' ? flaggedListings : filteredAllListings).length === 0 ? (
            <p className="text-[13px] text-[#596470] text-center py-12 bg-white rounded-xl border border-[#DDE2E7]">
              {tab === 'flagged' ? 'No flagged listings — queue is clear.' : 'No listings found.'}
            </p>
          ) : (
            (tab === 'flagged' ? flaggedListings : filteredAllListings).map((l) => {
              const reports = flagsByListing.get(l.id) || [];
              return (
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
                    {reports.some((r) => r.reason) && (
                      <div className="mt-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 text-[11.5px] text-red-900">
                        Report notes: {reports.map((r) => r.reason).filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {l.moderation_status !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === l.id}
                        onClick={() => handleModeration(l.id, 'approved', 'Approved by admin', l.status)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#15803D] hover:bg-emerald-800 text-white"
                      >
                        <IconCheck className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    {l.moderation_status !== 'removed' && (
                      <button
                        type="button"
                        disabled={busyId === l.id}
                        onClick={() => handleModeration(l.id, 'removed', 'Removed for policy violation', l.status)}
                        className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
