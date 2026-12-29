import { useEffect, useState } from 'react';
import Modal from '../../components/Modal';
import { MedicalReasonModal } from './TransferModals';
import {
  IconArrow,
  IconBox,
  IconCopy,
  IconEmail,
  IconLoader,
  IconMapPin,
  IconMsg,
  IconPhone,
  IconWhatsApp,
  IconX,
} from '../../components/Icons';
import { CATEGORY_COLORS } from '../../lib/constants';
import { parseListingImages } from '../../lib/format';
import { fetchListingContact } from '../../lib/api';

export default function ListingDetailModal({
  listing,
  user,
  onClose,
  onClaimRequest,
  onOpenChat,
  onToast,
}) {
  const [imgIndex, setImgIndex] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [showMedReason, setShowMedReason] = useState(false);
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
  const catStyle = CATEGORY_COLORS[listing.category] || CATEGORY_COLORS.Other;

  const handleClaim = async (reason = null) => {
    if (isOwner || isReserved || isTransferred || !user) return;
    if (listing.category === 'Medical Supplies' && !reason) {
      setShowMedReason(true);
      return;
    }
    setClaiming(true);
    try {
      await onClaimRequest(listing, reason);
      onClose();
    } finally {
      setClaiming(false);
    }
  };

  return (
    <>
      <Modal open onClose={onClose} labelledBy="listing-detail-title" className="w-full max-w-3xl">
        <div className="relative bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 max-h-[90dvh]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close listing details"
            className="absolute top-3 right-3 z-10 w-9 h-9 bg-white/90 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 shadow-sm"
          >
            <IconX />
          </button>

          <div className="relative w-full aspect-square sm:aspect-auto sm:h-full bg-slate-100">
            {images.length > 0 ? (
              <>
                <img src={images[imgIndex]} alt={listing.title} className="w-full h-full object-cover" />
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setImgIndex((i) => (i - 1 + images.length) % images.length)}
                      aria-label="Previous photo"
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/85 hover:bg-white rounded-full flex items-center justify-center text-slate-700 shadow-sm"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={() => setImgIndex((i) => (i + 1) % images.length)}
                      aria-label="Next photo"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/85 hover:bg-white rounded-full flex items-center justify-center text-slate-700 shadow-sm"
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
              <div className="w-full h-full min-h-[220px] flex items-center justify-center text-slate-300">
                <IconBox className="w-12 h-12" />
              </div>
            )}
          </div>

          <div className="p-6 flex flex-col overflow-y-auto">
            <div className="flex items-center gap-2 mb-2.5 flex-wrap">
              <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ring-1 ${catStyle}`}>
                {listing.category}
              </span>
              {isReserved && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {claimedByMe ? 'Claimed by You' : 'Pending Handoff'}
                </span>
              )}
              {isTransferred && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                  Transferred
                </span>
              )}
            </div>

            <h1 id="listing-detail-title" className="text-[19px] font-bold text-slate-900 mb-1 leading-tight">
              {listing.title}
            </h1>

            {(listing.organization || listing.owner_org_name || listing.owner_username) && (
              <p className="text-[12px] text-slate-500 mb-3">
                Posted by <strong>{listing.organization || listing.owner_org_name || listing.owner_username}</strong>
              </p>
            )}

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-500 mb-4">
              {(listing.location || listing.country) && (
                <span className="flex items-center gap-1">
                  <IconMapPin /> {[listing.location, listing.country].filter(Boolean).join(', ')}
                </span>
              )}
              {listing.quantity && (
                <span className="flex items-center gap-1">
                  <IconBox className="w-3.5 h-3.5" /> Qty: {listing.quantity}
                </span>
              )}
            </div>

            {listing.description && (
              <p className="text-[13px] text-slate-600 leading-relaxed mb-4 whitespace-pre-wrap">
                {listing.description}
              </p>
            )}

            {canSeeContact && contact && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Verified Handoff Contact
                </p>
                {contact.contact_email && (
                  <a href={`mailto:${contact.contact_email}`} className="flex items-center gap-2 text-[12px] text-blue-600 hover:underline">
                    <IconEmail /> {contact.contact_email}
                  </a>
                )}
                {contact.contact_phone && (
                  <a href={`tel:${contact.contact_phone}`} className="flex items-center gap-2 text-[12px] text-green-700 hover:underline">
                    <IconPhone /> {contact.contact_phone}
                  </a>
                )}
              </div>
            )}

            {!canSeeContact && !isOwner && (
              <p className="text-[11px] text-slate-400 mb-4">
                Donor contact details are private and unlock automatically once you claim this item.
              </p>
            )}

            <div className="mt-auto flex flex-col gap-2 pt-2">
              {!isReserved && !isTransferred && !isOwner && user && (
                <button
                  type="button"
                  onClick={() => handleClaim()}
                  disabled={claiming}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-xl text-[13px]"
                >
                  {claiming ? (
                    <>
                      <IconLoader /> Claiming…
                    </>
                  ) : (
                    <>
                      <IconArrow /> Claim This Item
                    </>
                  )}
                </button>
              )}

              {!isOwner && user && onOpenChat && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChat(listing);
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl text-[13px]"
                >
                  <IconMsg /> Message Donor
                </button>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = encodeURIComponent(
                      `Check out "${listing.title}" on Eqovely: ${window.location.origin}?listing=${listing.id}`
                    );
                    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 font-medium py-2 rounded-lg text-[12px] border border-green-100"
                >
                  <IconWhatsApp /> WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}?listing=${listing.id}`);
                    onToast?.('Link copied!', 'success');
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 font-medium py-2 rounded-lg text-[12px] border border-slate-200"
                >
                  <IconCopy className="w-3.5 h-3.5" /> Copy Link
                </button>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {showMedReason && (
        <MedicalReasonModal
          listingTitle={listing.title}
          onClose={() => setShowMedReason(false)}
          onSubmit={(reason) => {
            setShowMedReason(false);
            handleClaim(reason);
          }}
        />
      )}
    </>
  );
}
