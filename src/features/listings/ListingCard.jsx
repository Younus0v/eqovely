import { useState } from 'react';
import Modal from '../../components/Modal';
import PhotoLightbox from '../../components/PhotoLightbox';
import { CertificateModal, OwnerVerifyModal } from './TransferModals';
import {
  IconArrow,
  IconAward,
  IconBookmark,
  IconBox,
  IconCheck,
  IconCopy,
  IconEdit,
  IconFlag,
  IconHeart,
  IconLoader,
  IconMapPin,
  IconMsg,
  IconShield,
  IconTrash,
  IconWhatsApp,
  IconX,
} from '../../components/Icons';
import {
  CATEGORY_COLORS,
  ITEM_CONDITIONS,
  OWNER_TYPE_BADGE,
  PICKUP_METHODS,
} from '../../lib/constants';
import { parseListingImages, timeAgo } from '../../lib/format';
import {
  deleteListingAndPhotos,
  toggleListingFlag,
  updateListingDetails,
} from '../../lib/api';

export default function ListingCard({
  listing,
  user,
  isFlaggedByMe = false,
  isSavedByMe = false,
  isLikedByMe = false,
  onToggleSave,
  onToggleLike,
  onClaimRequest,
  onDelete,
  onTransferred,
  onUpdate,
  onFlagChange,
  onOpenChat,
  onCardClick,
  onToast,
}) {
  const [claiming, setClaiming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    title: listing.title || '',
    description: listing.description || '',
    quantity: listing.quantity || '',
    condition: listing.condition || 'Good',
    pickup_method: listing.pickup_method || 'Local Pickup',
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState(null);
  const [showOwnerVerify, setShowOwnerVerify] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const [imgError, setImgError] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [descExpanded, setDescExpanded] = useState(false);

  const images = parseListingImages(listing);
  const isOwner = Boolean(user && listing.owner_id === user.id);
  const isPending = listing.status === 'pending' || listing.status === 'claimed';
  const isTransferred = listing.status === 'transferred';
  const claimedByMe = Boolean(user && listing.claimer_id === user.id);
  const categoryStyle = CATEGORY_COLORS[listing.category] || CATEGORY_COLORS.Other;
  const ownerBadge = OWNER_TYPE_BADGE[listing.owner_type];

  const handleClaimClick = async () => {
    if (!user || isOwner || isPending || isTransferred) return;
    setClaiming(true);
    try {
      await onClaimRequest(listing);
    } finally {
      setClaiming(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.title.trim()) {
      setEditError('Title is required.');
      return;
    }
    setEditSaving(true);
    setEditError(null);
    try {
      const updated = await updateListingDetails(listing.id, {
        title: editForm.title.trim(),
        description: editForm.description.trim() || null,
        quantity: editForm.quantity ? parseInt(editForm.quantity, 10) : null,
        condition: editForm.condition || 'Good',
        pickup_method: editForm.pickup_method || 'Local Pickup',
      });
      if (onUpdate) onUpdate(updated);
      setShowEditModal(false);
      onToast?.('Listing updated.', 'success');
    } catch (err) {
      setEditError(err.message || 'Could not save changes.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await deleteListingAndPhotos(listing);
      setShowDeleteConfirm(false);
      onDelete?.(listing.id);
      onToast?.('Listing deleted.', 'info');
    } catch (err) {
      onToast?.(err.message || 'Could not delete listing.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleFlagToggle = async (e) => {
    e.stopPropagation();
    if (!user) return;
    try {
      const nextFlagged = await toggleListingFlag(listing.id, user.id, isFlaggedByMe);
      onFlagChange?.(listing.id, nextFlagged);
      onToast?.(
        nextFlagged ? 'Listing reported for moderation review.' : 'Report removed.',
        'info'
      );
    } catch (err) {
      onToast?.(err.message || 'Could not update report.', 'error');
    }
  };

  const desc = listing.description || '';
  const isLongDesc = desc.length > 115;

  return (
    <>
      <article
        onClick={onCardClick || undefined}
        className={`group bg-white border rounded-2xl overflow-hidden flex flex-col transition-all ${
          isTransferred
            ? 'opacity-70 border-[#EDF2EF]'
            : 'border-[#DCE3DF] hover:border-[#0B4F3F] hover:shadow-sm'
        } ${onCardClick ? 'cursor-pointer' : ''}`}
      >
        {images.length > 0 && !imgError && (
          <div className="relative w-full h-44 bg-[#EEF1F4] overflow-hidden">
            <img
              src={images[imgIdx]}
              alt={listing.title}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx(imgIdx);
              }}
              className="w-full h-full object-cover cursor-zoom-in"
            />
            {images.length > 1 && (
              <div
                className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`View photo ${i + 1}`}
                    onClick={() => setImgIdx(i)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      i === imgIdx ? 'bg-white scale-125' : 'bg-white/55'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="p-4 sm:p-5 flex flex-col gap-3 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3
                className={`font-display font-bold text-[15.5px] leading-snug truncate ${
                  isTransferred ? 'text-[#465B54]' : 'text-[#10201B] group-hover:text-[#0B4F3F]'
                }`}
              >
                {listing.title || 'Untitled'}
              </h3>
              {(listing.organization || listing.owner_org_name || listing.owner_username) && (
                <p className="text-[12px] text-[#465B54] mt-0.5 truncate">
                  {listing.organization || listing.owner_org_name || listing.owner_username}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              {listing.category && (
                <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded border ${categoryStyle}`}>
                  {listing.category}
                </span>
              )}
              {listing.created_at && (
                <span className="text-[10.5px] text-[#596470]">{timeAgo(listing.created_at)}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ownerBadge && (
              <span className={`text-[10.5px] font-semibold px-2 py-0.5 rounded ${ownerBadge.cls}`}>
                {ownerBadge.label}
              </span>
            )}
            {listing.condition && (
              <span className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-[#F8F9FA] border border-[#DDE2E7] text-[#374151]">
                {listing.condition}
              </span>
            )}
            {listing.pickup_method && (
              <span className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-[#F8F9FA] border border-[#DDE2E7] text-[#374151]">
                {listing.pickup_method}
              </span>
            )}
            {(listing.owner_transfers_completed || 0) >= 3 && (
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                Trusted Donor
              </span>
            )}
            {isPending && (
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900">
                {claimedByMe ? 'Claimed by You' : 'Pending Handoff'}
              </span>
            )}
            {isTransferred && (
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                Transferred
              </span>
            )}
          </div>

          {desc && (
            <div onClick={(e) => e.stopPropagation()}>
              <p className="text-[13px] text-[#596470] leading-relaxed">
                {isLongDesc && !descExpanded ? `${desc.slice(0, 115)}…` : desc}
              </p>
              {isLongDesc && (
                <button
                  type="button"
                  onClick={() => setDescExpanded((p) => !p)}
                  className="text-[12px] text-[#0B4F3F] hover:underline font-semibold mt-0.5"
                >
                  {descExpanded ? 'Show less' : 'Show more'}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 text-[12px] text-[#596470] flex-wrap">
            {listing.quantity && (
              <span className="flex items-center gap-1 font-mono text-[11.5px] text-[#141619] tabular-nums">
                <IconBox className="w-3.5 h-3.5 text-[#596470]" /> {listing.quantity} units
              </span>
            )}
            {(listing.country || listing.location) && (
              <span className="flex items-center gap-1 truncate">
                <IconMapPin />{' '}
                {[listing.location, listing.country].filter(Boolean).join(', ')}
              </span>
            )}
          </div>

          <div
            className="flex items-center justify-between pt-3 border-t border-[#EEF1F4] gap-2 flex-wrap mt-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {isOwner ? (
              <div className="flex items-center justify-between gap-2 flex-wrap w-full">
                <div className="flex items-center gap-2">
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => setShowOwnerVerify(true)}
                      className="flex items-center gap-1.5 text-[12px] font-semibold text-white bg-[#0B4F3F] hover:bg-[#083A2E] rounded-lg px-3 py-1.5 transition-colors"
                    >
                      <IconShield /> Verify PIN
                    </button>
                  )}
                  {isTransferred && (
                    <button
                      type="button"
                      onClick={() => setShowCertificate(true)}
                      className="flex items-center gap-1 text-[12px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg px-2.5 py-1"
                    >
                      <IconAward className="w-3.5 h-3.5" /> Record
                    </button>
                  )}
                  {!isPending && !isTransferred && (
                    <span className="text-[11.5px] text-[#596470] font-medium">Awaiting claim</span>
                  )}
                </div>

                {!isTransferred && (
                  <div className="flex items-center gap-1.5">
                    {user && onToggleLike && (
                      <button
                        type="button"
                        onClick={() => onToggleLike(listing.id)}
                        aria-pressed={isLikedByMe}
                        aria-label={isLikedByMe ? 'Unlike listing' : 'Like listing'}
                        title={isLikedByMe ? 'Unlike' : 'Like'}
                        className={`inline-flex items-center gap-1 text-[11.5px] font-semibold px-2 py-1 rounded-lg border transition-colors ${
                          isLikedByMe
                            ? 'text-rose-600 bg-rose-50 border-rose-200'
                            : 'text-[#465B54] hover:text-rose-600 border-[#DCE3DF] hover:bg-rose-50/50'
                        }`}
                      >
                        <IconHeart filled={isLikedByMe} className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{listing.likes_count || 0}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditForm({
                          title: listing.title || '',
                          description: listing.description || '',
                          quantity: listing.quantity || '',
                          condition: listing.condition || 'Good',
                          pickup_method: listing.pickup_method || 'Local Pickup',
                        });
                        setEditError(null);
                        setShowEditModal(true);
                      }}
                      className="flex items-center gap-1 text-[12px] font-medium text-[#10201B] hover:bg-[#EDF2EF] border border-[#DCE3DF] rounded-lg px-2.5 py-1"
                    >
                      <IconEdit /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={deleting}
                      className="flex items-center gap-1 text-[12px] font-medium text-red-700 hover:bg-red-50 border border-red-200 rounded-lg px-2.5 py-1"
                    >
                      <IconTrash /> Delete
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 flex-wrap w-full">
                <div>
                  {isTransferred ? (
                    claimedByMe ? (
                      <button
                        type="button"
                        onClick={() => setShowCertificate(true)}
                        className="flex items-center gap-1 text-[12px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1"
                      >
                        <IconAward className="w-3.5 h-3.5" /> Record
                      </button>
                    ) : (
                      <span className="text-[12px] text-[#596470]">Completed</span>
                    )
                  ) : claimedByMe ? (
                    <span className="text-[12px] font-semibold text-amber-800">
                      PIN Issued · Check Claimed
                    </span>
                  ) : isPending ? (
                    <span className="text-[12px] text-[#596470] font-medium">
                      Reserved
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleClaimClick}
                      disabled={claiming || !user}
                      className="flex items-center gap-1.5 text-[12px] font-semibold px-3.5 py-1.5 rounded-lg bg-[#0B4F3F] hover:bg-[#083A2E] disabled:bg-[#EDF2EF] disabled:text-[#8FA59D] text-white transition-colors"
                    >
                      {claiming ? (
                        <IconLoader />
                      ) : (
                        <>
                          Claim Item <IconArrow className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {user && onToggleLike && (
                    <button
                      type="button"
                      onClick={() => onToggleLike(listing.id)}
                      aria-pressed={isLikedByMe}
                      aria-label={isLikedByMe ? 'Unlike listing' : 'Like listing'}
                      title={isLikedByMe ? 'Liked' : 'Like this item'}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-semibold transition-colors ${
                        isLikedByMe
                          ? 'text-rose-600 bg-rose-50'
                          : 'text-[#465B54] hover:text-rose-600 hover:bg-rose-50/70'
                      }`}
                    >
                      <IconHeart filled={isLikedByMe} className="w-3.5 h-3.5" />
                      {(listing.likes_count || 0) > 0 && (
                        <span className="tabular-nums">{listing.likes_count}</span>
                      )}
                    </button>
                  )}
                  {user && onToggleSave && (
                    <button
                      type="button"
                      onClick={() => onToggleSave(listing.id)}
                      aria-pressed={isSavedByMe}
                      aria-label={isSavedByMe ? 'Remove bookmark' : 'Save listing'}
                      title={isSavedByMe ? 'Saved' : 'Save for later'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isSavedByMe
                          ? 'text-[#0B4F3F] bg-[#EBF3F0]'
                          : 'text-[#465B54] hover:text-[#0B4F3F] hover:bg-[#EDF2EF]'
                      }`}
                    >
                      <IconBookmark filled={isSavedByMe} />
                    </button>
                  )}
                  {user && onOpenChat && (
                    <button
                      type="button"
                      onClick={() => onOpenChat(listing)}
                      aria-label="Message donor"
                      title="Message donor"
                      className="p-1.5 text-[#596470] hover:text-[#141619] rounded-lg hover:bg-[#EEF1F4] transition-colors"
                    >
                      <IconMsg />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}?listing=${listing.id}`);
                      onToast?.('Listing link copied.', 'success');
                    }}
                    aria-label="Copy listing link"
                    title="Copy listing link"
                    className="p-1.5 text-[#596470] hover:text-[#141619] rounded-lg hover:bg-[#EEF1F4] transition-colors"
                  >
                    <IconCopy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const text = encodeURIComponent(
                        `Check out "${listing.title}" on Eqovely: ${window.location.origin}?listing=${listing.id}`
                      );
                      window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
                    }}
                    aria-label="Share on WhatsApp"
                    title="Share on WhatsApp"
                    className="p-1.5 text-[#596470] hover:text-emerald-700 rounded-lg hover:bg-emerald-50 transition-colors"
                  >
                    <IconWhatsApp />
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={handleFlagToggle}
                      aria-label={isFlaggedByMe ? 'Remove report' : 'Report listing'}
                      title={isFlaggedByMe ? 'Click to undo report' : 'Report listing'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isFlaggedByMe
                          ? 'text-red-700 bg-red-50'
                          : 'text-[#596470] hover:text-red-700 hover:bg-red-50'
                      }`}
                    >
                      <IconFlag />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </article>

      {showDeleteConfirm && (
        <Modal open onClose={() => setShowDeleteConfirm(false)} labelledBy={`del-${listing.id}`} className="w-full max-w-sm">
          <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl p-6 text-center">
            <div className="w-11 h-11 bg-red-50 border border-red-200 rounded-xl flex items-center justify-center mx-auto mb-4 text-red-700">
              <IconTrash className="w-5 h-5" />
            </div>
            <h1 id={`del-${listing.id}`} className="text-[17px] font-bold text-[#141619] mb-2">
              Delete listing?
            </h1>
            <p className="text-[13px] text-[#596470] mb-6">
              This permanently removes <strong>&ldquo;{listing.title}&rdquo;</strong> and its uploaded photos.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 text-[13.5px] font-semibold text-[#10201B] border border-[#DCE3DF] rounded-lg hover:bg-[#F6F7F4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="flex-1 py-2.5 text-[13.5px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:bg-[#94A3B8]"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showEditModal && (
        <Modal open onClose={() => setShowEditModal(false)} labelledBy={`edit-${listing.id}`} className="w-full max-w-md">
          <div className="relative bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl p-6">
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              aria-label="Close edit dialog"
              className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-lg text-[#596470] hover:bg-[#EEF1F4]"
            >
              <IconX />
            </button>
            <h1 id={`edit-${listing.id}`} className="text-lg font-bold text-[#141619] mb-5">
              Edit Listing
            </h1>
            {editError && (
              <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 text-[13px] text-red-800">
                {editError}
              </div>
            )}
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label htmlFor={`edit-title-${listing.id}`} className="block text-[12px] font-semibold text-[#141619] mb-1.5">
                  Title *
                </label>
                <input
                  id={`edit-title-${listing.id}`}
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  maxLength={100}
                  required
                  className="w-full border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={`edit-cond-${listing.id}`} className="block text-[12px] font-semibold text-[#141619] mb-1.5">
                    Condition
                  </label>
                  <select
                    id={`edit-cond-${listing.id}`}
                    value={editForm.condition}
                    onChange={(e) => setEditForm((f) => ({ ...f, condition: e.target.value }))}
                    className="w-full border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3 py-2.5 text-[13.5px]"
                  >
                    {ITEM_CONDITIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`edit-pickup-${listing.id}`} className="block text-[12px] font-semibold text-[#141619] mb-1.5">
                    Pickup
                  </label>
                  <select
                    id={`edit-pickup-${listing.id}`}
                    value={editForm.pickup_method}
                    onChange={(e) => setEditForm((f) => ({ ...f, pickup_method: e.target.value }))}
                    className="w-full border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3 py-2.5 text-[13.5px]"
                  >
                    {PICKUP_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor={`edit-desc-${listing.id}`} className="block text-[12px] font-semibold text-[#141619] mb-1.5">
                  Description
                </label>
                <textarea
                  id={`edit-desc-${listing.id}`}
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  maxLength={300}
                  className="w-full border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <div>
                <label htmlFor={`edit-qty-${listing.id}`} className="block text-[12px] font-semibold text-[#141619] mb-1.5">
                  Quantity
                </label>
                <input
                  id={`edit-qty-${listing.id}`}
                  type="number"
                  min="1"
                  value={editForm.quantity}
                  onChange={(e) => setEditForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="w-full border border-[#DDE2E7] focus:border-[#141619] focus:outline-none rounded-lg px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <button
                type="submit"
                disabled={editSaving}
                className="w-full flex items-center justify-center gap-2 bg-[#0B4F3F] hover:bg-[#083A2E] disabled:bg-[#94A3B8] text-white font-semibold py-2.5 rounded-lg text-[14px]"
              >
                {editSaving ? (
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

      {showOwnerVerify && (
        <OwnerVerifyModal
          listing={listing}
          onVerified={(id, res) => onTransferred?.(id, res)}
          onClose={() => setShowOwnerVerify(false)}
        />
      )}

      {showCertificate && (
        <CertificateModal listing={listing} onClose={() => setShowCertificate(false)} />
      )}

      {lightboxIdx !== null && images.length > 0 && (
        <PhotoLightbox images={images} startIdx={lightboxIdx} onClose={() => setLightboxIdx(null)} />
      )}
    </>
  );
}
