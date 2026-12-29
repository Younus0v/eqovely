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
      showToast('Claim cancelled.', 'info');
      load();
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Could not cancel claim.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-[22px] font-bold text-slate-900">Claimed Items</h1>
        <p className="text-[13px] text-slate-500 mt-0.5">
          Your private 6-digit pickup PINs — share with the donor only in person at handoff
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          {[1, 2, 3].map((i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<IconBox className="w-8 h-8" />}
          title="No claimed items yet"
          body="Browse available surplus listings and claim what your school, clinic, or community needs."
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
              <div key={l.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-slate-300">
                    {img ? (
                      <img src={img} alt={l.title} className="w-full h-full object-cover" />
                    ) : (
                      <IconBox className="w-7 h-7" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-[15px] font-bold text-slate-900">{l.title}</h2>
                      <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[l.status] || 'bg-slate-100 text-slate-600'}`}>
                        {STATUS_LABEL[l.status] || l.status}
                      </span>
                    </div>
                    <p className="text-[12px] text-slate-500 mt-0.5">
                      {l.category} · {[l.location, l.country].filter(Boolean).join(', ') || 'Global'} · {timeAgo(l.created_at)}
                    </p>
                    {(l.owner_org_name || l.owner_username) && (
                      <p className="text-[12px] text-slate-500 mt-0.5">
                        Donor: {l.owner_org_name || l.owner_username}
                      </p>
                    )}
                  </div>
                </div>

                {isPending && pin && (
                  <div className="mt-4 bg-blue-50 border border-blue-200 rounded-2xl p-4">
                    <p className="text-[11px] font-semibold text-blue-700 uppercase tracking-wide mb-2">
                      Your Private Pickup PIN
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[30px] font-black text-blue-700 tracking-widest">
                        {pin}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(String(pin));
                          showToast('PIN copied!', 'success');
                        }}
                        className="flex items-center gap-1.5 text-[12px] font-semibold text-blue-700 bg-white border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-100"
                      >
                        <IconCopy className="w-3.5 h-3.5" /> Copy PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenChat?.(l)}
                        className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700 bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50"
                      >
                        <IconMsg className="w-3.5 h-3.5" /> Message Donor
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(l)}
                        className="ml-auto text-[12px] font-medium text-red-600 hover:underline"
                      >
                        Cancel Claim
                      </button>
                    </div>
                  </div>
                )}

                {isTransferred && (
                  <div className="mt-4 flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                    <span className="text-[12px] font-semibold text-green-800">
                      ✓ Transfer verified and completed
                    </span>
                    <button
                      type="button"
                      onClick={() => setCertListing(l)}
                      className="flex items-center gap-1.5 text-[12px] font-semibold text-green-700 hover:underline"
                    >
                      <IconAward className="w-4 h-4" /> View Certificate
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {certListing && (
        <CertificateModal listing={certListing} onClose={() => setCertListing(null)} />
      )}
    </div>
  );
}
