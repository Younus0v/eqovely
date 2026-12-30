import { useCallback, useEffect, useState } from 'react';
import Modal from '../../components/Modal';
import {
  cancelPendingClaim,
  deleteListingAndPhotos,
  fetchMyListings,
  updateListingDetails,
} from '../../lib/api';
import {
  ITEM_CONDITIONS,
  PICKUP_METHODS,
  STATUS_BADGE,
  STATUS_LABEL,
} from '../../lib/constants';
import { parseListingImages, timeAgo } from '../../lib/format';
import { EmptyState, SkeletonRow } from '../../components/FeedbackUI';
import {
  IconAward,
  IconBox,
  IconCheck,
  IconEdit,
  IconLoader,
  IconMsg,
  IconPlus,
  IconShield,
  IconTrash,
  IconX,
} from '../../components/Icons';
import { CertificateModal, OwnerVerifyModal } from '../listings/TransferModals';
import { useToast } from '../../contexts/ToastContext';

export default function MyListingsView({ user, refreshTrigger, onRefresh, onPostNew, onOpenChat }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyListing, setVerifyListing] = useState(null);
  const [certListing, setCertListing] = useState(null);
  const [editingListing, setEditingListing] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    quantity: '',
    condition: 'Good',
    pickup_method: 'Local Pickup',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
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

  const openEdit = (l) => {
    setEditingListing(l);
    setEditForm({
      title: l.title || '',
      description: l.description || '',
      quantity: l.quantity || '',
      condition: ITEM_CONDITIONS.includes(l.condition) ? l.condition : 'Good',
      pickup_method: l.pickup_method || 'Local Pickup',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingListing || !editForm.title.trim()) return;
    const rawQty = String(editForm.quantity ?? '').trim();
    let parsedQty = null;
    if (rawQty !== '') {
      const qNum = Number(rawQty);
      if (!Number.isInteger(qNum) || qNum < 1 || qNum > 1_000_000) {
        showToast('Quantity must be a whole number between 1 and 1,000,000.', 'error');
        return;
      }
      parsedQty = qNum;
    }
    setSavingEdit(true);
    try {
      const updated = await updateListingDetails(editingListing.id, {
        title: editForm.title.trim(),
        description: editForm.description.trim() || null,
        quantity: parsedQty,
        condition: editForm.condition || 'Good',
        pickup_method: editForm.pickup_method || 'Local Pickup',
      });
      // Preserve enriched claimer_name / claimer_username fields on pending listings
      setItems((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      setEditingListing(null);
      showToast('Listing updated.', 'success');
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Could not save listing.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCancelClaim = async (listing) => {
    if (busyId) return;
    setBusyId(listing.id);
    try {
      await cancelPendingClaim(listing.id);
      showToast('Pending claim released. Item is available again.', 'info');
      load();
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Could not cancel claim.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || busyId) return;
    const listing = deleteTarget;
    setBusyId(listing.id);
    try {
      await deleteListingAndPhotos(listing);
      setItems((prev) => prev.filter((x) => x.id !== listing.id));
      setDeleteTarget(null);
      showToast('Listing deleted.', 'info');
      onRefresh?.();
    } catch (err) {
      showToast(err.message || 'Failed to delete listing.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-display text-[22px] font-bold text-[#111827]">My Listings</h1>
          <p className="text-[13px] text-[#6B7280] mt-0.5">
            Manage items you&apos;ve posted. Claimed items stay listed as Pending Pickup until you enter the recipient&apos;s 6-digit code — then the listing closes and records the verified handoff for both accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={onPostNew}
          className="flex items-center gap-1.5 bg-[#111827] hover:bg-[#1F2937] text-white font-semibold px-3.5 py-2 rounded-lg text-[13px] shrink-0 transition-colors"
        >
          <IconPlus className="w-3.5 h-3.5" /> Post New
        </button>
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
          title="No listings yet"
          body="Publish your first surplus lot to route it directly to schools, nonprofits, or community members."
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
                className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <div className="w-14 h-14 rounded-lg bg-[#F3F4F6] overflow-hidden shrink-0 flex items-center justify-center text-[#9CA3AF]">
                    {img ? (
                      <img src={img} alt={l.title} className="w-full h-full object-cover" />
                    ) : (
                      <IconBox className="w-6 h-6" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[15px] font-bold text-[#111827] truncate">{l.title}</p>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      {l.category} · {l.condition || 'Good'} · {l.pickup_method || 'Local Pickup'} ·{' '}
                      {timeAgo(l.created_at)}
                      {l.quantity ? ` · Qty ${l.quantity}` : ''}
                    </p>
                    {isPending && l.claimer_name && (
                      <p className="text-[11.5px] text-amber-800 font-medium mt-1">
                        Claimed by <span className="font-semibold">{l.claimer_name}</span> — ask for their 6-digit code at pickup
                      </p>
                    )}
                    {isTransferred && (
                      <p className="text-[11.5px] text-emerald-700 font-medium mt-1">
                        PIN verified{l.claimer_name ? ` from ${l.claimer_name}` : ''} · Removed from marketplace
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end shrink-0">
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded ${STATUS_BADGE[l.status] || 'bg-[#F3F4F6] text-[#6B7280]'}`}>
                    {STATUS_LABEL[l.status] || l.status}
                  </span>

                  {isPending && (
                    <>
                      <button
                        type="button"
                        onClick={() => setVerifyListing(l)}
                        className="flex items-center gap-1.5 text-[12px] font-semibold text-white bg-[#111827] hover:bg-[#1F2937] px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <IconShield /> Verify PIN
                      </button>
                      {onOpenChat && l.claimer_id && (
                        <button
                          type="button"
                          onClick={() => onOpenChat(l)}
                          className="flex items-center gap-1.5 text-[12px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] px-2.5 py-1.5 rounded-lg transition-colors"
                        >
                          <IconMsg className="w-3.5 h-3.5" /> Message
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === l.id}
                        onClick={() => handleCancelClaim(l)}
                        className="text-[12px] font-medium text-[#6B7280] hover:text-amber-800 disabled:opacity-50 border border-[#D1D5DB] px-2.5 py-1.5 rounded-lg"
                      >
                        {busyId === l.id ? 'Releasing…' : 'Release Claim'}
                      </button>
                    </>
                  )}

                  {isTransferred && (
                    <button
                      type="button"
                      onClick={() => setCertListing(l)}
                      className="flex items-center gap-1 text-[12px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg"
                    >
                      <IconAward className="w-3.5 h-3.5" /> Record
                    </button>
                  )}

                  {!isTransferred && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(l)}
                        aria-label={`Edit ${l.title}`}
                        className="p-2 text-[#111827] hover:bg-[#F3F4F6] rounded-lg border border-[#E5E7EB]"
                      >
                        <IconEdit />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === l.id}
                        onClick={() => setDeleteTarget(l)}
                        aria-label={`Delete ${l.title}`}
                        className="p-2 text-red-700 hover:bg-red-50 disabled:opacity-50 rounded-lg border border-red-200"
                      >
                        <IconTrash />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingListing && (
        <Modal open onClose={() => setEditingListing(null)} labelledBy="my-edit-title" className="w-full max-w-md">
          <div className="relative bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl p-6">
            <button
              type="button"
              onClick={() => setEditingListing(null)}
              aria-label="Close edit dialog"
              className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
            >
              <IconX />
            </button>
            <h1 id="my-edit-title" className="text-lg font-bold text-[#111827] mb-5">
              Edit Listing
            </h1>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label htmlFor="my-edit-name" className="block text-[12px] font-semibold text-[#111827] mb-1.5">
                  Title *
                </label>
                <input
                  id="my-edit-name"
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  maxLength={100}
                  required
                  className="w-full border border-[#D1D5DB] focus:border-[#111827] focus:outline-none rounded-lg px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="my-edit-cond" className="block text-[12px] font-semibold text-[#111827] mb-1.5">
                    Condition
                  </label>
                  <select
                    id="my-edit-cond"
                    value={editForm.condition}
                    onChange={(e) => setEditForm((f) => ({ ...f, condition: e.target.value }))}
                    className="w-full border border-[#D1D5DB] focus:border-[#111827] focus:outline-none rounded-lg px-3 py-2.5 text-[13.5px]"
                  >
                    {ITEM_CONDITIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="my-edit-pickup" className="block text-[12px] font-semibold text-[#111827] mb-1.5">
                    Pickup
                  </label>
                  <select
                    id="my-edit-pickup"
                    value={editForm.pickup_method}
                    onChange={(e) => setEditForm((f) => ({ ...f, pickup_method: e.target.value }))}
                    className="w-full border border-[#D1D5DB] focus:border-[#111827] focus:outline-none rounded-lg px-3 py-2.5 text-[13.5px]"
                  >
                    {PICKUP_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="my-edit-desc" className="block text-[12px] font-semibold text-[#111827] mb-1.5">
                  Description
                </label>
                <textarea
                  id="my-edit-desc"
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  maxLength={300}
                  className="w-full border border-[#D1D5DB] focus:border-[#111827] focus:outline-none rounded-lg px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <div>
                <label htmlFor="my-edit-qty" className="block text-[12px] font-semibold text-[#111827] mb-1.5">
                  Quantity
                </label>
                <input
                  id="my-edit-qty"
                  type="number"
                  min="1"
                  value={editForm.quantity}
                  onChange={(e) => setEditForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="w-full border border-[#D1D5DB] focus:border-[#111827] focus:outline-none rounded-lg px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <button
                type="submit"
                disabled={savingEdit}
                className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg text-[13.5px]"
              >
                {savingEdit ? (
                  <>
                    <IconLoader /> Saving…
                  </>
                ) : (
                  <>
                    <IconCheck /> Save Changes
                  </>
                )}
              </button>
            </form>
          </div>
        </Modal>
      )}

      {verifyListing && (
        <OwnerVerifyModal
          listing={verifyListing}
          onClose={() => setVerifyListing(null)}
          onVerified={() => {
            showToast('Transfer verified and completed.', 'success');
            load();
            onRefresh?.();
          }}
        />
      )}

      {deleteTarget && (
        <Modal open onClose={() => setDeleteTarget(null)} labelledBy="my-del-title" className="w-full max-w-sm">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl p-6 text-center">
            <div className="w-10 h-10 bg-red-50 border border-red-200 rounded-xl flex items-center justify-center mx-auto mb-3.5 text-red-600">
              <IconTrash className="w-5 h-5" />
            </div>
            <h1 id="my-del-title" className="text-[16px] font-bold text-[#111827] mb-1.5">
              Delete listing?
            </h1>
            <p className="text-[13px] text-[#6B7280] mb-5">
              This permanently removes <strong>&ldquo;{deleteTarget.title}&rdquo;</strong> and its uploaded photos.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={busyId === deleteTarget.id}
                className="flex-1 py-2 text-[13px] font-semibold text-[#111827] border border-[#D1D5DB] rounded-lg hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={busyId === deleteTarget.id}
                className="flex-1 py-2 text-[13px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:bg-gray-300"
              >
                {busyId === deleteTarget.id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {certListing && (
        <CertificateModal listing={certListing} onClose={() => setCertListing(null)} />
      )}
    </div>
  );
}
