import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAdminModerationData,
  moderateListing,
  setInstitutionVerified,
} from '../../lib/api';
import { downloadImpactReport, timeAgo } from '../../lib/format';
import { STATUS_BADGE, STATUS_LABEL } from '../../lib/constants';
import { IconCheck, IconDownload, IconFlag, IconLoader, IconShield } from '../../components/Icons';
import { useToast } from '../../contexts/ToastContext';

export default function AdminModerationView({ isAdmin }) {
  const [data, setData] = useState({ listings: [], flags: [], profiles: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('flagged'); // flagged | institutions | all
  const [busyId, setBusyId] = useState(null);
  const showToast = useToast();

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await fetchAdminModerationData();
      setData(res);
    } catch (err) {
      showToast(err.message || 'Could not load moderation queue.', 'error');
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

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
        <p className="text-[14px] font-bold text-red-800">Administrator Access Required</p>
        <p className="text-[12px] text-red-600 mt-1">
          Moderation actions are enforced server-side via JWT app_metadata role checks.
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
        nextVerified ? 'Institution marked as verified!' : 'Verification revoked.',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not update verification.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <IconShield />
            </span>
            <h1 className="text-[22px] font-bold text-slate-900">Admin Moderation</h1>
          </div>
          <p className="text-[13px] text-slate-500 mt-1">
            Review reported listings, verify institutional recipients, and export live impact reports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadImpactReport(data.listings)}
            className="flex items-center gap-1.5 text-[12px] font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl"
          >
            <IconDownload /> Export Impact Report
          </button>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="text-[12px] font-semibold text-slate-600 bg-white border border-slate-200 px-3.5 py-2 rounded-xl flex items-center gap-1.5"
          >
            {loading && <IconLoader />} Refresh
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Listings', value: data.listings.length, cls: 'text-slate-900' },
          { label: 'Flagged / Review', value: flaggedListings.length, cls: 'text-rose-600' },
          { label: 'Registered Users', value: data.profiles.length, cls: 'text-blue-600' },
          { label: 'Institutions', value: institutions.length, cls: 'text-green-600' },
        ].map((m) => (
          <div key={m.label} className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
            <p className={`text-2xl font-extrabold ${m.cls}`}>{m.value}</p>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2" role="tablist">
        {[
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
            className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12 text-slate-400">
          <IconLoader className="w-6 h-6" />
        </div>
      ) : tab === 'institutions' ? (
        institutions.length === 0 ? (
          <p className="text-[13px] text-slate-500 text-center py-12 bg-white rounded-2xl border border-slate-100">
            No School/Non-Profit Recipient accounts registered yet.
          </p>
        ) : (
          <div className="space-y-3">
            {institutions.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-[14px] font-bold text-slate-900">
                      {p.org_name || p.username}
                    </p>
                    {p.is_verified ? (
                      <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                        ✓ Verified
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        Pending Review
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-slate-500">
                    @{p.username} · {p.email || 'No email'} · {p.region || 'No region'}
                  </p>
                  <p className="text-[12px] text-slate-600">
                    Domain: <strong>{p.institution_domain || '—'}</strong> · Tax ID:{' '}
                    <strong>{p.tax_id || '—'}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() => handleVerifyInstitution(p.id, !p.is_verified)}
                  className={`px-4 py-2 rounded-xl text-[12px] font-semibold shrink-0 transition-all ${
                    p.is_verified
                      ? 'border border-red-200 text-red-600 hover:bg-red-50'
                      : 'bg-green-600 hover:bg-green-700 text-white'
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
            <p className="text-[13px] text-slate-500 text-center py-12 bg-white rounded-2xl border border-slate-100">
              {tab === 'flagged' ? 'No flagged listings — queue is clear!' : 'No listings found.'}
            </p>
          ) : (
            (tab === 'flagged' ? flaggedListings : data.listings).map((l) => (
              <div
                key={l.id}
                className="bg-white border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[14px] font-bold text-slate-900">{l.title}</p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_BADGE[l.status] || 'bg-slate-100 text-slate-600'}`}>
                      {STATUS_LABEL[l.status] || l.status}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        l.moderation_status === 'removed'
                          ? 'bg-red-100 text-red-700'
                          : l.moderation_status === 'flagged'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-green-50 text-green-700'
                      }`}
                    >
                      mod: {l.moderation_status}
                    </span>
                    {(l.flags || 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                        <IconFlag /> {l.flags} report{l.flags === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    {l.category} · {l.owner_org_name || l.owner_username || l.owner_id} · {timeAgo(l.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {l.moderation_status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyId === l.id}
                      onClick={() => handleModeration(l.id, 'approved', 'Approved by admin')}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-green-600 hover:bg-green-700 text-white"
                    >
                      <IconCheck className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {l.moderation_status !== 'removed' && (
                    <button
                      type="button"
                      disabled={busyId === l.id}
                      onClick={() => handleModeration(l.id, 'removed', 'Removed for policy violation')}
                      className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-red-600 hover:bg-red-700 text-white"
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
