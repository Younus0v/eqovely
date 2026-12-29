import { useState } from 'react';
import Modal from '../../components/Modal';
import PhotoLightbox from '../../components/PhotoLightbox';
import {
  CertificateModal,
  MedicalReasonModal,
  OwnerVerifyModal,
} from './TransferModals';
import {
  IconArrow,
  IconAward,
  IconBox,
  IconCheck,
  IconCopy,
  IconEdit,
  IconFlag,
  IconLoader,
  IconMapPin,
  IconMsg,
  IconShield,
  IconTrash,
  IconWhatsApp,
  IconX,
} from '../../components/Icons';
import { CATEGORY_COLORS, OWNER_TYPE_BADGE } from '../../lib/constants';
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
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState(null);
  const [showOwnerVerify, setShowOwnerVerify] = useState(false);
  const [showMedReason, setShowMedReason] = useState(false);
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

  const handleClaimClick = async (reason = null) => {
    if (!user || isOwner || isPending || isTransferred) return;
    if (listing.category === 'Medical Supplies' && !reason) {
      setShowMedReason(true);
      return;
    }
    setClaiming(true);
    try {
      await onClaimRequest(listing, reason);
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
      });
      if (onUpdate) onUpdate(updated);
      setShowEditModal(false);
      onToast?.('Listing updated!', 'success');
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
        className={`group bg-white border rounded-2xl overflow-hidden flex flex-col transition-all duration-200 ${
          isTransferred
            ? 'opacity-70 border-slate-100'
            : 'border-slate-100 hover:border-blue-200 hover:shadow-lg hover:-translate-y-0.5'
        } ${onCardClick ? 'cursor-pointer' : ''}`}
      >
        {images.length > 0 && !imgError && (
          <div className="relative w-full h-44 bg-slate-100 overflow-hidden">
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

        <div className="p-5 flex flex-col gap-3 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3
                className={`font-semibold text-[15px] leading-snug truncate ${
                  isTransferred ? 'text-slate-500' : 'text-slate-900 group-hover:text-blue-700'
                }`}
              >
                {listing.title || 'Untitled'}
              </h3>
              {(listing.organization || listing.owner_org_name || listing.owner_username) && (
                <p className="text-[12px] text-slate-400 mt-0.5 font-medium truncate">
                  {listing.organization || listing.owner_org_name || listing.owner_username}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              {listing.category && (
                <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ring-1 ${categoryStyle}`}>
                  {listing.category}
                </span>
              )}
              {listing.created_at && (
                <span className="text-[10px] text-slate-400">{timeAgo(listing.created_at)}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ownerBadge && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${ownerBadge.cls}`}>
                {ownerBadge.label}
              </span>
            )}
            {(listing.owner_transfers_completed || 0) >= 3 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-700">
                ✓ Trusted Donor
              </span>
            )}
            {isPending && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                {claimedByMe ? 'Claimed by You — Awaiting Pickup' : 'Pending Handoff'}
              </span>
            )}
            {isTransferred && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-green-100 text-green-700">
                ✓ Transferred
              </span>
            )}
          </div>

          {desc && (
            <div onClick={(e) => e.stopPropagation()}>
              <p className="text-[13px] text-slate-500 leading-relaxed">
                {isLongDesc && !descExpanded ? `${desc.slice(0, 115)}…` : desc}
              </p>
              {isLongDesc && (
                <button
                  type="button"
                  onClick={() => setDescExpanded((p) => !p)}
                  className="text-[12px] text-blue-600 hover:underline font-medium mt-0.5"
                >
                  {descExpanded ? 'Show less' : 'Show more'}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 text-[12px] text-slate-500 flex-wrap">
            {listing.quantity && (
              <span className="flex items-center gap-1">
                <IconBox className="w-3.5 h-3.5" /> {listing.quantity} units
              </span>
            )}
            {(listing.country || listing.location) && (
              <span className="flex items-center gap-1">
                <IconMapPin />{' '}
                {[listing.location, listing.country].filter(Boolean).join(', ')}
              </span>
            )}
          </div>

          <div
            className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2 flex-wrap mt-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {isOwner ? (
              <div className="flex items-center justify-between gap-2 flex-wrap w-full">
                <div className="flex items-center gap-2">
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => setShowOwnerVerify(true)}
                      className="flex items-center gap-1.5 text-[12px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-3 py-1.5 transition-all shadow-sm"
                    >
                      <IconShield /> Enter Recipient PIN
                    </button>
                  )}
                  {isTransferred && (
                    <button
                      type="button"
                      onClick={() => setShowCertificate(true)}
                      className="flex items-center gap-1 text-[12px] font-semibold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 rounded-lg px-2.5 py-1"
                    >
                      <IconAward className="w-3.5 h-3.5" /> Certificate
                    </button>
                  )}
                  {!isPending && !isTransferred && (
                    <span className="text-[11px] text-slate-400 font-medium">Awaiting claim</span>
                  )}
                </div>

                {!isTransferred && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditForm({
                          title: listing.title || '',
                          description: listing.description || '',
                          quantity: listing.quantity || '',
                        });
                        setEditError(null);
                        setShowEditModal(true);
                      }}
                      className="flex items-center gap-1 text-[12px] font-medium text-slate-600 hover:text-blue-600 border border-slate-200 rounded-lg px-2.5 py-1"
                    >
                      <IconEdit /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={deleting}
                      className="flex items-center gap-1 text-[12px] font-medium text-red-500 hover:text-red-700 border border-red-100 rounded-lg px-2.5 py-1"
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
                        className="flex items-center gap-1 text-[12px] font-semibold text-green-700 bg-green-50 border border-green-200 rounded-lg px-2.5 py-1"
                      >
                        <IconAward className="w-3.5 h-3.5" /> Certificate
                      </button>
                    ) : (
                      <span className="text-[12px] text-slate-400">Completed</span>
                    )
                  ) : claimedByMe ? (
                    <span className="text-[12px] font-semibold text-amber-700">
                      PIN Issued · Check Claimed Items
                    </span>
                  ) : isPending ? (
                    <span className="text-[12px] text-slate-400 font-medium">
                      Reserved by another recipient
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleClaimClick()}
                      disabled={claiming || !user}
                      className="flex items-center gap-1.5 text-[12px] font-semibold px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white transition-all shadow-sm"
                    >
                      {claiming ? (
                        <IconLoader />
                      ) : (
                        <>
                          Claim Item <IconArrow />
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {user && onOpenChat && (
                    <button
                      type="button"
                      onClick={() => onOpenChat(listing)}
                      aria-label="Message donor"
                      title="Message donor"
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <IconMsg />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}?listing=${listing.id}`);
                      onToast?.('Link copied!', 'success');
                    }}
                    aria-label="Copy listing link"
                    title="Copy listing link"
                    className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 transition-colors"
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
                    className="p-1.5 text-slate-400 hover:text-green-600 rounded-lg hover:bg-green-50 transition-colors"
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
                          ? 'text-rose-600 bg-rose-50'
                          : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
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
          <div className="bg-white rounded-3xl shadow-2xl p-6 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
              <IconTrash className="w-5 h-5" />
            </div>
            <h1 id={`del-${listing.id}`} className="text-[17px] font-bold text-slate-900 mb-2">
              Delete Listing?
            </h1>
            <p className="text-[13px] text-slate-500 mb-6">
              This will permanently delete <strong>&ldquo;{listing.title}&rdquo;</strong> and its photos.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 text-[14px] font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="flex-1 py-3 text-[14px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:bg-slate-300"
              >
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showEditModal && (
        <Modal open onClose={() => setShowEditModal(false)} labelledBy={`edit-${listing.id}`} className="w-full max-w-md">
          <div className="relative bg-white rounded-3xl shadow-2xl p-6">
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              aria-label="Close edit dialog"
              className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
            >
              <IconX />
            </button>
            <h1 id={`edit-${listing.id}`} className="text-lg font-bold text-slate-900 mb-5">
              Edit Listing
            </h1>
            {editError && (
              <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13px] text-red-700">
                {editError}
              </div>
            )}
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label htmlFor={`edit-title-${listing.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
                  Title *
                </label>
                <input
                  id={`edit-title-${listing.id}`}
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  maxLength={100}
                  required
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
                />
              </div>
              <div>
                <label htmlFor={`edit-desc-${listing.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
                  Description
                </label>
                <textarea
                  id={`edit-desc-${listing.id}`}
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  maxLength={300}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
                />
              </div>
              <div>
                <label htmlFor={`edit-qty-${listing.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
                  Quantity
                </label>
                <input
                  id={`edit-qty-${listing.id}`}
                  type="number"
                  min="1"
                  value={editForm.quantity}
                  onChange={(e) => setEditForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
                />
              </div>
              <button
                type="submit"
                disabled={editSaving}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold py-3 rounded-xl text-[14px]"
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

      {showMedReason && (
        <MedicalReasonModal
          listingTitle={listing.title}
          onClose={() => setShowMedReason(false)}
          onSubmit={(reason) => {
            setShowMedReason(false);
            handleClaimClick(reason);
          }}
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
