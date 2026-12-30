import { useCallback, useEffect, useState } from 'react';
import {
  cancelPendingClaim,
  fetchClaimedListingsWithPins,
} from '../../lib/api';
import { STATUS_BADGE, STATUS_LABEL } from '../../lib/constants';
import { parseListingImages, timeAgo } from '../../lib/format';
import { EmptyState, SkeletonRow } from '../../components/FeedbackUI';
import {
  IconAward,
  IconBox,
  IconCheck,
  IconCopy,
  IconMsg,
} from '../../components/Icons';
import { CertificateModal } from '../listings/TransferModals';
import { useToast } from '../../contexts/ToastContext';

export default function ClaimedItemsView({
  user,
  refreshTrigger,
  onRefresh,
  onBrowse,
  onOpenChat,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [certListing, setCertListing] = useState(null);
  const showToast = useToast();

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await fetchClaimedListingsWithPins(user.id);
      setItems(data);
    } catch (err) {
      showToast(err.message || 'Could not load claimed items.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.id, showToast]);

  useEffect(() => {
    load();
  }, [load, refreshTrigger]);

  const handleCancel = async (listing) => {
    try {
      await cancelPendingClaim(listing.id);
      showToast('Claim released. The listing is back in the marketplace.', 'info');
      load();
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Could not cancel claim.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-[22px] font-bold text-[#111827]">Claimed Items</h1>
        <p className="text-[13px] text-[#6B7280] mt-0.5 leading-relaxed">
          Your private 6-digit pickup codes — give your code to the donor in person after inspecting the item. Once they
          enter your code, the listing leaves the marketplace and the verified handoff is recorded on both accounts.
          Uncollected holds release back to Available after 7 days (listings are never deleted).
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          {[1, 2, 3].map((i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<IconBox className="w-7 h-7" />}
          title="No claimed items yet"
          body="Browse available surplus listings and claim what your school, nonprofit, or community needs."
          action="Browse Listings"
          onAction={onBrowse}
        />
      ) : (
        <div className="space-y-4">
          {items.map((l) => {
            const img = parseListingImages(l)[0] || null;
            const pin = l.claim?.pin_code;
            const isPending = l.status === 'pending' || l.status === 'claimed';
            const isTransferred = l.status === 'transferred';

            return (
              <div key={l.id} className="bg-white border border-[#E5E7EB] rounded-xl p-5">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-lg bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center text-[#9CA3AF]">
                    {img ? (
                      <img src={img} alt={l.title} className="w-full h-full object-cover" />
                    ) : (
                      <IconBox className="w-7 h-7" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display text-[16px] font-bold text-[#111827]">{l.title}</h2>
                      <span className={`shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded ${STATUS_BADGE[l.status] || 'bg-[#F3F4F6] text-[#6B7280]'}`}>
                        {STATUS_LABEL[l.status] || l.status}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      {l.category} · {l.pickup_method || 'Local Pickup'} · {[l.location, l.country].filter(Boolean).join(', ') || 'See details'} · {timeAgo(l.created_at)}
                    </p>
                    {(l.owner_org_name || l.owner_username) && (
                      <p className="text-[12px] text-[#6B7280] mt-0.5">
                        Donor: <span className="text-[#111827] font-medium">{l.owner_org_name || l.owner_username}</span>
                      </p>
                    )}
                  </div>
                </div>

                {isPending && pin && (
                  <div className="mt-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <p className="text-[11.5px] font-semibold text-[#111827] uppercase tracking-wider">
                        Private Pickup PIN
                      </p>
                      {l.claim?.expires_at && (
                        <span className="text-[11px] font-mono text-[#6B7280]">
                          {(() => {
                            const daysLeft = Math.max(
                              0,
                              Math.ceil((new Date(l.claim.expires_at).getTime() - Date.now()) / 86_400_000)
                            );
                            return daysLeft === 0
                              ? 'Hold releases today'
                              : `Hold releases in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`;
                          })()}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-[26px] font-bold text-[#111827] tracking-[0.25em] tabular-nums">
                        {pin}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(String(pin));
                          showToast('PIN copied.', 'success');
                        }}
                        className="flex items-center gap-1.5 text-[12px] font-semibold text-[#111827] bg-white border border-[#D1D5DB] px-3 py-1.5 rounded-lg hover:bg-[#F3F4F6]"
                      >
                        <IconCopy className="w-3.5 h-3.5" /> Copy PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenChat?.(l)}
                        className="flex items-center gap-1.5 text-[12px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <IconMsg className="w-3.5 h-3.5" /> Message Donor
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(l)}
                        className="ml-auto text-[12px] font-medium text-red-700 hover:underline"
                      >
                        Cancel Claim
                      </button>
                    </div>
                  </div>
                )}

                {isTransferred && (
                  <div className="mt-4 flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-900">
                      <IconCheck className="w-4 h-4 text-emerald-700" />
                      Code verified by {l.owner_org_name || l.owner_username || 'donor'} · Handoff recorded
                    </span>
                    <button
                      type="button"
                      onClick={() => setCertListing(l)}
                      className="flex items-center gap-1.5 text-[12px] font-semibold text-emerald-800 hover:underline"
                    >
                      <IconAward className="w-4 h-4" /> View Record
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {certListing && (
        <CertificateModal
          listing={{
            ...certListing,
            claimer_name: certListing.claimer_name || user?.org_name || user?.username || 'You',
          }}
          onClose={() => setCertListing(null)}
        />
      )}
    </div>
  );
}
