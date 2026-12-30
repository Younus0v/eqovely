import { useState } from 'react';
import Modal from '../../components/Modal';
import PhotoLightbox from '../../components/PhotoLightbox';
import { CertificateModal, OwnerVerifyModal } from './TransferModals';
import {
  CategoryIcon,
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
  IconX,
} from '../../components/Icons';
import {
  CONDITION_BADGE,
  ITEM_CONDITIONS,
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
  viewMode = 'grid', // 'grid' | 'list'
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
    condition: ITEM_CONDITIONS.includes(listing.condition) ? listing.condition : 'Good',
    pickup_method: listing.pickup_method || 'Local Pickup',
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState(null);
  const [showOwnerVerify, setShowOwnerVerify] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const [imgError, setImgError] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const images = parseListingImages(listing);
  const isOwner = Boolean(user && listing.owner_id === user.id);
  const isPending = listing.status === 'pending' || listing.status === 'claimed';
  const isTransferred = listing.status === 'transferred';
  const claimedByMe = Boolean(user && listing.claimer_id === user.id);
  const condCls = CONDITION_BADGE[listing.condition] || CONDITION_BADGE.Good;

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

  const isList = viewMode === 'list';

  return (
    <>
      <article
        onClick={onCardClick || undefined}
        className={`group bg-white border rounded-xl overflow-hidden flex transition-all ${
          isList ? 'flex-col sm:flex-row' : 'flex-col'
        } ${
          isTransferred
            ? 'opacity-70 border-[#F3F4F6]'
            : 'border-[#E5E7EB] hover:border-[#9CA3AF] hover:shadow-sm'
        } ${onCardClick ? 'cursor-pointer' : ''}`}
      >
        {/* Photo / Clean Placeholder */}
        <div
          className={`relative bg-[#F3F4F6] overflow-hidden shrink-0 ${
            isList ? 'w-full sm:w-44 aspect-[4/3] sm:aspect-auto sm:min-h-[140px]' : 'w-full aspect-[4/3]'
          }`}
        >
          {images.length > 0 && !imgError ? (
            <>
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
                className="w-full h-full object-cover cursor-zoom-in group-hover:scale-[1.02] transition-transform duration-300"
              />
              {images.length > 1 && (
                <div
                  className="absolute bottom-2 left-0 right-0 flex justify-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`View photo ${i + 1}`}
                      onClick={() => setImgIdx(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        i === imgIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#9CA3AF] gap-1">
              <CategoryIcon category={listing.category} className="w-7 h-7" />
              <span className="text-[11px] font-medium">{listing.category || 'Surplus'}</span>
            </div>
          )}

          <span className="absolute top-2 left-2 bg-white/95 text-[#111827] text-[10px] font-bold px-2 py-0.5 rounded border border-[#E5E7EB]">
            FREE
          </span>

          {isPending && (
            <span className="absolute top-2 right-2 bg-amber-50/95 text-amber-800 border border-amber-200 text-[10px] font-semibold px-2 py-0.5 rounded">
              {claimedByMe ? 'Claimed by You' : 'Reserved'}
            </span>
          )}
          {isTransferred && (
            <span className="absolute top-2 right-2 bg-emerald-50/95 text-emerald-700 border border-emerald-200 text-[10px] font-semibold px-2 py-0.5 rounded">
              Transferred
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-3.5 flex flex-col gap-2 flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3
                className={`font-semibold text-[14px] leading-snug truncate ${
                  isTransferred ? 'text-[#6B7280]' : 'text-[#111827] group-hover:text-[#2563EB]'
                }`}
              >
                {listing.title || 'Untitled'}
              </h3>
              {(listing.organization || listing.owner_org_name || listing.owner_username) && (
                <p className="text-[11.5px] text-[#6B7280] mt-0.5 truncate">
                  {listing.organization || listing.owner_org_name || listing.owner_username}
                  {(listing.owner_transfers_completed || 0) >= 3 && (
                    <span className="ml-1.5 text-[#2563EB] font-semibold">· Trusted</span>
                  )}
                </p>
              )}
            </div>
            {listing.created_at && (
              <span className="text-[10.5px] text-[#9CA3AF] shrink-0 mt-0.5">
                {timeAgo(listing.created_at)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {listing.category && (
              <span className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151]">
                {listing.category}
              </span>
            )}
            {listing.condition && (
              <span className={`text-[10.5px] font-medium px-2 py-0.5 rounded border ${condCls}`}>
                {listing.condition}
              </span>
            )}
            {listing.pickup_method && (
              <span className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#4B5563]">
                {listing.pickup_method}
              </span>
            )}
          </div>

          {listing.description && (
            <p className="text-[12.5px] text-[#6B7280] leading-relaxed line-clamp-2">
              {listing.description}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#6B7280]">
            <span className="flex items-center gap-1 truncate">
              <IconMapPin className="w-3 h-3 shrink-0" />
              {[listing.location, listing.country].filter(Boolean).join(', ') || 'See details'}
            </span>
            <span className="flex items-center gap-1 font-mono text-[11px] font-semibold text-[#111827] tabular-nums shrink-0">
              <IconBox className="w-3 h-3 text-[#6B7280]" /> {listing.quantity || 1}
            </span>
          </div>

          {/* Action bar */}
          <div
            className="flex items-center justify-between pt-2.5 border-t border-[#F3F4F6] gap-2 flex-wrap mt-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {isOwner ? (
              <div className="flex items-center justify-between gap-2 flex-wrap w-full">
                <div className="flex items-center gap-1.5">
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => setShowOwnerVerify(true)}
                      className="flex items-center gap-1 text-[11.5px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg px-2.5 py-1.5 transition-colors"
                    >
                      <IconShield className="w-3.5 h-3.5" /> Verify PIN
                    </button>
                  )}
                  {isTransferred && (
                    <button
                      type="button"
                      onClick={() => setShowCertificate(true)}
                      className="flex items-center gap-1 text-[11.5px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg px-2.5 py-1"
                    >
                      <IconAward className="w-3.5 h-3.5" /> Record
                    </button>
                  )}
                  {!isPending && !isTransferred && (
                    <span className="text-[11px] text-[#6B7280] font-medium">Your listing</span>
                  )}
                </div>

                {!isTransferred && (
                  <div className="flex items-center gap-1">
                    {user && onToggleLike && (
                      <button
                        type="button"
                        onClick={() => onToggleLike(listing.id)}
                        aria-pressed={isLikedByMe}
                        aria-label={isLikedByMe ? 'Unlike listing' : 'Like listing'}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg border transition-colors ${
                          isLikedByMe
                            ? 'text-rose-600 bg-rose-50 border-rose-200'
                            : 'text-[#6B7280] hover:text-rose-600 border-[#E5E7EB]'
                        }`}
                      >
                        <IconHeart filled={isLikedByMe} className="w-3 h-3" />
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
                          condition: ITEM_CONDITIONS.includes(listing.condition) ? listing.condition : 'Good',
                          pickup_method: listing.pickup_method || 'Local Pickup',
                        });
                        setEditError(null);
                        setShowEditModal(true);
                      }}
                      aria-label={`Edit ${listing.title}`}
                      className="p-1.5 text-[#374151] hover:bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg"
                    >
                      <IconEdit />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={deleting}
                      aria-label={`Delete ${listing.title}`}
                      className="p-1.5 text-red-600 hover:bg-red-50 border border-red-200 rounded-lg"
                    >
                      <IconTrash />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-1.5 flex-wrap w-full">
                <div>
                  {isTransferred ? (
                    claimedByMe ? (
                      <button
                        type="button"
                        onClick={() => setShowCertificate(true)}
                        className="flex items-center gap-1 text-[11.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1"
                      >
                        <IconAward className="w-3.5 h-3.5" /> Record
                      </button>
                    ) : (
                      <span className="text-[11.5px] text-[#6B7280]">Completed</span>
                    )
                  ) : claimedByMe ? (
                    <span className="text-[11.5px] font-semibold text-amber-700">
                      PIN Issued · Claimed
                    </span>
                  ) : isPending ? (
                    <span className="text-[11.5px] text-[#6B7280] font-medium">Reserved</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleClaimClick}
                      disabled={claiming || !user}
                      className="flex items-center gap-1 text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] text-white transition-colors"
                    >
                      {claiming ? (
                        <IconLoader className="w-3.5 h-3.5" />
                      ) : (
                        <>
                          Claim <IconArrow className="w-3 h-3" />
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-0.5">
                  {user && onToggleLike && (
                    <button
                      type="button"
                      onClick={() => onToggleLike(listing.id)}
                      aria-pressed={isLikedByMe}
                      aria-label={isLikedByMe ? 'Unlike listing' : 'Like listing'}
                      title={isLikedByMe ? 'Liked' : 'Like'}
                      className={`inline-flex items-center gap-1 px-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        isLikedByMe
                          ? 'text-rose-600 bg-rose-50'
                          : 'text-[#6B7280] hover:text-rose-600 hover:bg-rose-50'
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
                      title={isSavedByMe ? 'Saved' : 'Save'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isSavedByMe
                          ? 'text-[#2563EB] bg-[#EFF6FF]'
                          : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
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
                      className="p-1.5 text-[#6B7280] hover:text-[#2563EB] rounded-lg hover:bg-[#EFF6FF] transition-colors"
                    >
                      <IconMsg className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}?listing=${listing.id}`);
                      onToast?.('Listing link copied.', 'success');
                    }}
                    aria-label="Copy listing link"
                    title="Copy link"
                    className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg hover:bg-[#F3F4F6] transition-colors"
                  >
                    <IconCopy className="w-3.5 h-3.5" />
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={handleFlagToggle}
                      aria-label={isFlaggedByMe ? 'Remove report' : 'Report listing'}
                      title={isFlaggedByMe ? 'Remove report' : 'Report'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isFlaggedByMe
                          ? 'text-red-600 bg-red-50'
                          : 'text-[#6B7280] hover:text-red-600 hover:bg-red-50'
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
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl p-6 text-center">
            <div className="w-10 h-10 bg-red-50 border border-red-200 rounded-xl flex items-center justify-center mx-auto mb-3.5 text-red-600">
              <IconTrash className="w-5 h-5" />
            </div>
            <h1 id={`del-${listing.id}`} className="text-[16px] font-bold text-[#111827] mb-1.5">
              Delete listing?
            </h1>
            <p className="text-[13px] text-[#6B7280] mb-5">
              This permanently removes <strong>&ldquo;{listing.title}&rdquo;</strong> and its uploaded photos.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2 text-[13px] font-semibold text-[#111827] border border-[#D1D5DB] rounded-lg hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="flex-1 py-2 text-[13px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:bg-gray-300"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showEditModal && (
        <Modal open onClose={() => setShowEditModal(false)} labelledBy={`edit-${listing.id}`} className="w-full max-w-md">
          <div className="relative bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl p-6">
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              aria-label="Close edit dialog"
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
            >
              <IconX />
            </button>
            <h1 id={`edit-${listing.id}`} className="text-[17px] font-bold text-[#111827] mb-4">
              Edit Listing
            </h1>
            {editError && (
              <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 text-[12.5px] text-red-700">
                {editError}
              </div>
            )}
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label htmlFor={`edit-title-${listing.id}`} className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Title *
                </label>
                <input
                  id={`edit-title-${listing.id}`}
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  maxLength={100}
                  required
                  className="w-full border border-[#D1D5DB] focus:border-[#2563EB] focus:outline-none rounded-lg px-3 py-2 text-[13.5px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={`edit-cond-${listing.id}`} className="block text-[12px] font-semibold text-[#111827] mb-1">
                    Condition
                  </label>
                  <select
                    id={`edit-cond-${listing.id}`}
                    value={editForm.condition}
                    onChange={(e) => setEditForm((f) => ({ ...f, condition: e.target.value }))}
                    className="w-full border border-[#D1D5DB] focus:border-[#2563EB] focus:outline-none rounded-lg px-3 py-2 text-[13px]"
                  >
                    {ITEM_CONDITIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`edit-pickup-${listing.id}`} className="block text-[12px] font-semibold text-[#111827] mb-1">
                    Pickup
                  </label>
                  <select
                    id={`edit-pickup-${listing.id}`}
                    value={editForm.pickup_method}
                    onChange={(e) => setEditForm((f) => ({ ...f, pickup_method: e.target.value }))}
                    className="w-full border border-[#D1D5DB] focus:border-[#2563EB] focus:outline-none rounded-lg px-3 py-2 text-[13px]"
                  >
                    {PICKUP_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor={`edit-desc-${listing.id}`} className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Description
                </label>
                <textarea
                  id={`edit-desc-${listing.id}`}
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  maxLength={300}
                  className="w-full border border-[#D1D5DB] focus:border-[#2563EB] focus:outline-none rounded-lg px-3 py-2 text-[13.5px]"
                />
              </div>
              <div>
                <label htmlFor={`edit-qty-${listing.id}`} className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Quantity
                </label>
                <input
                  id={`edit-qty-${listing.id}`}
                  type="number"
                  min="1"
                  value={editForm.quantity}
                  onChange={(e) => setEditForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="w-full border border-[#D1D5DB] focus:border-[#2563EB] focus:outline-none rounded-lg px-3 py-2 text-[13.5px]"
                />
              </div>
              <button
                type="submit"
                disabled={editSaving}
                className="w-full flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg text-[13.5px]"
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
