import { useCallback, useEffect, useState } from 'react';
import {
  cancelPendingClaim,
  deleteListingAndPhotos,
  fetchMyListings,
} from '../../lib/api';
import { STATUS_BADGE, STATUS_LABEL } from '../../lib/constants';
import { parseListingImages, timeAgo } from '../../lib/format';
import { EmptyState, SkeletonRow } from '../../components/FeedbackUI';
import {
  IconAward,
  IconBox,
  IconPlus,
  IconShield,
  IconTrash,
} from '../../components/Icons';
import { CertificateModal, OwnerVerifyModal } from '../listings/TransferModals';
import { useToast } from '../../contexts/ToastContext';

export default function MyListingsView({ user, refreshTrigger, onRefresh, onPostNew }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyListing, setVerifyListing] = useState(null);
  const [certListing, setCertListing] = useState(null);
  const showToast = useToast();

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await fetchMyListings(user.id);
      setItems(data);
    } catch (err) {
      showToast(err.message || 'Could not load your listings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.id, showToast]);

  useEffect(() => {
    load();
  }, [load, refreshTrigger]);

  const handleCancelClaim = async (listing) => {
    try {
      await cancelPendingClaim(listing.id);
      showToast('Pending claim cancelled. Item is available again.', 'info');
      load();
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Could not cancel claim.', 'error');
    }
  };

  const handleDelete = async (listing) => {
    try {
      await deleteListingAndPhotos(listing);
      setItems((prev) => prev.filter((x) => x.id !== listing.id));
      showToast('Listing deleted.', 'info');
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Failed to delete listing.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900">My Listings</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Manage surplus items you&apos;ve posted and verify pickup PINs
          </p>
        </div>
        <button
          type="button"
          onClick={onPostNew}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-xl text-[13px] shadow-sm"
        >
          <IconPlus /> Post New
        </button>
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
          title="No listings yet"
          body="Post your first surplus item to connect it with schools, clinics, or community members."
          action="Post an Item"
          onAction={onPostNew}
        />
      ) : (
        <div className="space-y-3">
          {items.map((l) => {
            const img = parseListingImages(l)[0] || null;
            const isPending = l.status === 'pending' || l.status === 'claimed';
            const isTransferred = l.status === 'transferred';

            return (
              <div
                key={l.id}
                className="bg-white border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4 shadow-sm"
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-slate-300">
                    {img ? (
                      <img src={img} alt={l.title} className="w-full h-full object-cover" />
                    ) : (
                      <IconBox className="w-6 h-6" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-slate-900 truncate">{l.title}</p>
                    <p className="text-[12px] text-slate-500 mt-0.5">
                      {l.category} · {timeAgo(l.created_at)}
                      {l.quantity ? ` · Qty ${l.quantity}` : ''}
                    </p>
                    {l.claim_reason && isPending && (
                      <p className="text-[11px] text-teal-700 bg-teal-50 border border-teal-100 rounded-lg px-2.5 py-1 mt-1.5">
                        Medical request note: {l.claim_reason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end shrink-0">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[l.status] || 'bg-slate-100 text-slate-600'}`}>
                    {STATUS_LABEL[l.status] || l.status}
                  </span>

                  {isPending && (
                    <>
                      <button
                        type="button"
                        onClick={() => setVerifyListing(l)}
                        className="flex items-center gap-1.5 text-[12px] font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg shadow-sm"
                      >
                        <IconShield /> Enter Recipient PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelClaim(l)}
                        className="text-[12px] font-medium text-slate-500 hover:text-amber-700 border border-slate-200 px-2.5 py-1.5 rounded-lg"
                      >
                        Release Claim
                      </button>
                    </>
                  )}

                  {isTransferred && (
                    <button
                      type="button"
                      onClick={() => setCertListing(l)}
                      className="flex items-center gap-1 text-[12px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2.5 py-1.5 rounded-lg"
                    >
                      <IconAward className="w-3.5 h-3.5" /> Certificate
                    </button>
                  )}

                  {!isTransferred && (
                    <button
                      type="button"
                      onClick={() => handleDelete(l)}
                      aria-label={`Delete ${l.title}`}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg border border-red-100"
                    >
                      <IconTrash />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {verifyListing && (
        <OwnerVerifyModal
          listing={verifyListing}
          onClose={() => setVerifyListing(null)}
          onVerified={() => {
            showToast('Transfer verified and completed!', 'success');
            load();
            onRefresh?.();
          }}
        />
      )}

      {certListing && (
        <CertificateModal listing={certListing} onClose={() => setCertListing(null)} />
      )}
    </div>
  );
}
