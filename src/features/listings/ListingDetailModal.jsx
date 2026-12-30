import { useEffect, useState } from 'react';
import Modal from '../../components/Modal';
import {
  CategoryIcon,
  IconArrow,
  IconBookmark,
  IconBox,
  IconCopy,
  IconEmail,
  IconHeart,
  IconLoader,
  IconMapPin,
  IconMsg,
  IconPhone,
  IconShare,
  IconX,
} from '../../components/Icons';
import { CONDITION_BADGE } from '../../lib/constants';
import { parseListingImages } from '../../lib/format';
import { fetchListingContact } from '../../lib/api';

export default function ListingDetailModal({
  listing,
  user,
  isSavedByMe = false,
  isLikedByMe = false,
  onToggleSave,
  onToggleLike,
  onClose,
  onClaimRequest,
  onOpenChat,
  onRequireAuth,
  onToast,
}) {
  const [imgIndex, setImgIndex] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [contact, setContact] = useState(null);

  const isOwner = Boolean(user && listing?.owner_id === user.id);
  const claimedByMe = Boolean(user && listing?.claimer_id === user.id);
  const isReserved = listing?.status === 'pending' || listing?.status === 'claimed';
  const isTransferred = listing?.status === 'transferred';
  const canSeeContact = isOwner || claimedByMe;

  useEffect(() => {
    setImgIndex(0);
    setContact(null);
    if (!listing?.id || !canSeeContact) return;
    let active = true;
    fetchListingContact(listing.id).then((c) => {
      if (active) setContact(c);
    });
    return () => {
      active = false;
    };
  }, [listing?.id, canSeeContact]);

  if (!listing) return null;

  const images = parseListingImages(listing);
  const condCls = CONDITION_BADGE[listing.condition] || CONDITION_BADGE.Good;
  const shareUrl = `${window.location.origin}?listing=${listing.id}`;

  const handleClaim = async () => {
    if (isOwner || isReserved || isTransferred || !user || !onClaimRequest) return;
    setClaiming(true);
    try {
      await onClaimRequest(listing);
      onClose();
    } finally {
      setClaiming(false);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: listing.title, url: shareUrl });
        return;
      } catch {
        // Fallback to copy
      }
    }
    navigator.clipboard?.writeText(shareUrl);
    onToast?.('Listing link copied.', 'success');
  };

  return (
    <Modal open onClose={onClose} labelledBy="listing-detail-title" className="w-full max-w-3xl">
      <div className="relative bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 max-h-[88dvh]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close listing details"
          className="absolute top-3 right-3 z-10 w-8 h-8 bg-white/95 border border-[#E5E7EB] rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#111827] shadow-xs"
        >
          <IconX />
        </button>

        <div className="relative w-full aspect-[4/3] sm:aspect-auto sm:h-full bg-[#F3F4F6]">
          {images.length > 0 ? (
            <>
              <img src={images[imgIndex]} alt={listing.title} className="w-full h-full object-cover" />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setImgIndex((i) => (i - 1 + images.length) % images.length)}
                    aria-label="Previous photo"
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white rounded-lg flex items-center justify-center text-[#111827] shadow-sm"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIndex((i) => (i + 1) % images.length)}
                    aria-label="Next photo"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white rounded-lg flex items-center justify-center text-[#111827] shadow-sm"
                  >
                    ›
                  </button>
                  <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {images.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setImgIndex(i)}
                        aria-label={`Photo ${i + 1}`}
                        className={`rounded-full transition-all ${
                          i === imgIndex ? 'w-4 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/60'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center text-[#9CA3AF] gap-1.5">
              <CategoryIcon category={listing.category} className="w-11 h-11" />
              <span className="text-[12px] font-medium">{listing.category || 'Surplus'}</span>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 flex flex-col overflow-y-auto">
          <div className="flex items-center gap-1.5 mb-2 flex-wrap pr-8">
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE]">
              FREE
            </span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151]">
              {listing.category}
            </span>
            {listing.condition && (
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${condCls}`}>
                {listing.condition}
              </span>
            )}
            {listing.pickup_method && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#4B5563]">
                {listing.pickup_method}
              </span>
            )}
            {isReserved && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                {claimedByMe ? 'Claimed by You' : 'Pending Pickup'}
              </span>
            )}
            {isTransferred && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                Transferred
              </span>
            )}
          </div>

          <h1 id="listing-detail-title" className="font-display text-[19px] font-bold text-[#111827] mb-1 leading-tight">
            {listing.title}
          </h1>

          {(listing.organization || listing.owner_org_name || listing.owner_username) && (
            <p className="text-[12.5px] text-[#6B7280] mb-3">
              Posted by <strong className="text-[#111827]">{listing.organization || listing.owner_org_name || listing.owner_username}</strong>
            </p>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#6B7280] mb-4">
            {(listing.location || listing.country) && (
              <span className="flex items-center gap-1">
                <IconMapPin /> {[listing.location, listing.country].filter(Boolean).join(', ')}
              </span>
            )}
            {listing.quantity && (
              <span className="flex items-center gap-1 font-mono text-[12px] text-[#111827] tabular-nums">
                <IconBox className="w-3.5 h-3.5 text-[#6B7280]" /> Qty {listing.quantity}
              </span>
            )}
            <span className="flex items-center gap-1 text-[12px] text-rose-600 font-semibold tabular-nums">
              <IconHeart filled={isLikedByMe || (listing.likes_count || 0) > 0} className="w-3.5 h-3.5" />
              {listing.likes_count || 0} {(listing.likes_count || 0) === 1 ? 'like' : 'likes'}
            </span>
          </div>

          {listing.description && (
            <p className="text-[13px] text-[#374151] leading-relaxed mb-4 whitespace-pre-wrap">
              {listing.description}
            </p>
          )}

          {canSeeContact && contact && (
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-3.5 mb-4 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#111827] uppercase tracking-wider">
                Handoff Contact
              </p>
              {contact.contact_email && (
                <a href={`mailto:${contact.contact_email}`} className="flex items-center gap-2 text-[12.5px] text-[#2563EB] hover:underline">
                  <IconEmail /> {contact.contact_email}
                </a>
              )}
              {contact.contact_phone && (
                <a href={`tel:${contact.contact_phone}`} className="flex items-center gap-2 text-[12.5px] text-[#111827] hover:underline">
                  <IconPhone /> {contact.contact_phone}
                </a>
              )}
            </div>
          )}

          {!canSeeContact && !isOwner && (
            <p className="text-[11.5px] text-[#6B7280] bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg px-3 py-2 mb-4">
              Items are shared as-is. Donor contact details unlock only for the active claimer.
            </p>
          )}

          <div className="mt-auto flex flex-col gap-2 pt-2">
            {!user && onRequireAuth && !isReserved && !isTransferred && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="w-full flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold py-2.5 rounded-lg text-[13px]"
              >
                Sign in free to claim or message donor <IconArrow className="w-3.5 h-3.5" />
              </button>
            )}

            {!isReserved && !isTransferred && !isOwner && user && (
              <button
                type="button"
                onClick={handleClaim}
                disabled={claiming}
                className="w-full flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg text-[13px]"
              >
                {claiming ? (
                  <>
                    <IconLoader /> Claiming…
                  </>
                ) : (
                  <>
                    Claim This Item <IconArrow className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}

            {user && (
              <div className="flex gap-2">
                {!isOwner && onOpenChat && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChat(listing);
                      onClose();
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] font-semibold py-2 rounded-lg text-[12.5px]"
                  >
                    <IconMsg /> Message Donor
                  </button>
                )}
                {onToggleLike && (
                  <button
                    type="button"
                    onClick={() => onToggleLike(listing.id)}
                    aria-pressed={isLikedByMe}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-[12.5px] font-semibold transition-colors ${
                      isLikedByMe
                        ? 'bg-rose-50 border-rose-200 text-rose-600'
                        : 'bg-white border-[#E5E7EB] text-[#374151] hover:bg-rose-50 hover:text-rose-600'
                    }`}
                  >
                    <IconHeart filled={isLikedByMe} />
                    <span>{isLikedByMe ? 'Liked' : 'Like'}</span>
                  </button>
                )}
                {!isOwner && onToggleSave && (
                  <button
                    type="button"
                    onClick={() => onToggleSave(listing.id)}
                    aria-pressed={isSavedByMe}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-[12.5px] font-semibold transition-colors ${
                      isSavedByMe
                        ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]'
                        : 'bg-white border-[#E5E7EB] text-[#374151] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <IconBookmark filled={isSavedByMe} />
                    {isSavedByMe ? 'Saved' : 'Save'}
                  </button>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl);
                  onToast?.('Listing link copied.', 'success');
                }}
                className="flex-1 flex items-center justify-center gap-1.5 bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#374151] font-medium py-2 rounded-lg text-[12px] border border-[#E5E7EB]"
              >
                <IconCopy className="w-3.5 h-3.5" /> Copy Link
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="flex-1 flex items-center justify-center gap-1.5 bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#374151] font-medium py-2 rounded-lg text-[12px] border border-[#E5E7EB]"
              >
                <IconShare className="w-3.5 h-3.5" /> Share
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
