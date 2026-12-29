import { useState } from 'react';
import Modal from '../../components/Modal';
import {
  IconAward,
  IconCheck,
  IconCopy,
  IconLoader,
  IconShield,
  IconX,
} from '../../components/Icons';
import { EWASTE_WEIGHTS } from '../../lib/constants';
import { verifyTransferPin } from '../../lib/api';

export function RecipientPinModal({ pin, listing, onClose }) {
  const [copied, setCopied] = useState(false);
  const digits = String(pin || '').padStart(6, '0').split('');

  const handleCopy = () => {
    navigator.clipboard?.writeText(String(pin)).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal open onClose={onClose} labelledBy="pin-modal-title" className="w-full max-w-sm">
      <div className="relative bg-white rounded-3xl shadow-2xl p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
          <IconCheck className="w-8 h-8" />
        </div>

        <h1 id="pin-modal-title" className="text-[20px] font-bold text-slate-900 mb-1">
          Item Claimed!
        </h1>
        <p className="text-[13px] text-slate-500 mb-6 leading-relaxed">
          Show this 6-digit PIN to <strong>{listing?.owner_org_name || listing?.owner_username || 'the donor'}</strong>{' '}
          only when you meet in person to collect <strong>&ldquo;{listing?.title}&rdquo;</strong>.
        </p>

        <div className="flex items-center justify-center gap-2 mb-2" aria-label={`Your pickup PIN is ${pin}`}>
          {digits.map((d, i) => (
            <div
              key={i}
              className="w-10 h-12 bg-blue-50 border-2 border-blue-200 rounded-xl flex items-center justify-center text-[22px] font-black text-blue-700 select-none"
            >
              {d}
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mb-5">
          Only you can see this PIN. You can always view it later in Claimed Items.
        </p>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all mb-3"
        >
          {copied ? (
            <>
              <IconCheck /> Copied!
            </>
          ) : (
            <>
              <IconCopy /> Copy PIN
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onClose}
          className="w-full text-[13px] text-slate-500 hover:text-slate-700 py-2"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}

export function OwnerVerifyModal({ listing, onVerified, onClose }) {
  const [pinInput, setPinInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [locked, setLocked] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = pinInput.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setError('Enter all 6 digits shown on the recipient’s screen.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await verifyTransferPin(listing.id, cleaned);
      setSuccess(true);
      setTimeout(() => {
        if (onVerified) onVerified(listing.id, result);
        onClose();
      }, 1400);
    } catch (err) {
      setError(err.message || 'Verification failed. Please try again.');
      if (err.details?.locked) setLocked(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} labelledBy="verify-pin-title" className="w-full max-w-sm">
      <div className="relative bg-white rounded-3xl shadow-2xl p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close PIN verification dialog"
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
        >
          <IconX />
        </button>

        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-4 text-blue-600">
          <IconShield className="w-6 h-6" />
        </div>

        <h1 id="verify-pin-title" className="text-xl font-bold text-slate-900 mb-1">
          Authorize Transfer
        </h1>
        <p className="text-[13px] text-slate-500 mb-5 leading-relaxed">
          Ask the recipient for their 6-digit pickup PIN and enter it below to complete the transfer of{' '}
          <strong>{listing.title}</strong>.
        </p>

        {success ? (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-3 text-white">
              <IconCheck />
            </div>
            <p className="text-[14px] font-bold text-green-800">Transfer Verified!</p>
            <p className="text-[12px] text-green-600 mt-1">
              Your impact stats and donor record have been updated.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13px] text-red-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="donor-pin-input" className="sr-only">
                6-digit recipient pickup PIN
              </label>
              <input
                id="donor-pin-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                autoFocus
                disabled={locked || loading}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (error) setError(null);
                }}
                placeholder="000000"
                className="w-full text-center text-3xl font-black tracking-[0.35em] bg-slate-50 border-2 border-slate-300 focus:border-blue-500 rounded-2xl px-4 py-4 focus:outline-none text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading || locked || pinInput.length < 6}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl text-[14px] transition-all"
            >
              {loading ? (
                <>
                  <IconLoader /> Verifying…
                </>
              ) : (
                <>
                  <IconShield /> Complete Transfer
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-400 text-center">
              Verified server-side. Up to 5 attempts allowed before automatic lockout.
            </p>
          </form>
        )}
      </div>
    </Modal>
  );
}

export function MedicalReasonModal({ listingTitle, onSubmit, onClose }) {
  const [reason, setReason] = useState('');
  const wordCount = reason.trim().split(/\s+/).filter(Boolean).length;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (wordCount < 5) return;
    onSubmit(reason.trim());
  };

  return (
    <Modal open onClose={onClose} labelledBy="med-reason-title" className="w-full max-w-md">
      <div className="relative bg-white rounded-3xl shadow-2xl p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close medical request dialog"
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
        >
          <IconX />
        </button>

        <h1 id="med-reason-title" className="text-[17px] font-bold text-slate-900 mb-1">
          Medical Supplies Request
        </h1>
        <p className="text-[13px] text-slate-500 mb-3 leading-relaxed">
          For safety, briefly explain how your clinic, school, or organization will use{' '}
          <strong>&ldquo;{listingTitle}&rdquo;</strong> (5–60 words).
        </p>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 mb-4">
          <p className="text-[11px] text-amber-800 leading-relaxed">
            Disclaimer: Eqovely does not clinically inspect medical items. Always consult a qualified medical
            professional before using donated supplies.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor="med-reason-textarea" className="sr-only">
            Reason for requesting medical supplies
          </label>
          <textarea
            id="med-reason-textarea"
            value={reason}
            onChange={(e) => {
              const words = e.target.value.trim().split(/\s+/).filter(Boolean);
              if (words.length <= 60) setReason(e.target.value);
            }}
            placeholder="e.g. Our community school clinic needs first-aid kits for 200 students this term..."
            rows={4}
            required
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[13px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 resize-y"
          />
          <p className="text-[11px] text-slate-500">{wordCount}/60 words (minimum 5)</p>
          <button
            type="submit"
            disabled={wordCount < 5}
            className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl text-[14px]"
          >
            <IconCheck /> Submit Request &amp; Claim
          </button>
        </form>
      </div>
    </Modal>
  );
}

export function CertificateModal({ listing, onClose }) {
  const date = new Date(listing.updated_at || listing.created_at || Date.now()).toLocaleDateString(
    'en-US',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );
  const eWaste = (EWASTE_WEIGHTS[listing.category] || 3) * (listing.quantity || 1);

  return (
    <Modal open onClose={onClose} labelledBy="cert-title" className="w-full max-w-lg">
      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-br from-blue-600 to-blue-800 px-8 py-8 text-white text-center">
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <IconAward className="w-7 h-7" />
          </div>
          <p className="text-blue-200 text-[11px] font-semibold tracking-widest uppercase mb-1">
            Eqovely Impact Certificate
          </p>
          <h1 id="cert-title" className="text-2xl font-bold">
            Resource Transfer Verified
          </h1>
          <p className="text-blue-200 text-[13px] mt-1">{date}</p>
        </div>

        <div className="px-8 py-7">
          <p className="text-center text-[13px] text-slate-500 mb-5">
            This certifies the verified reallocation of:
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-5 text-center">
            <h2 className="text-xl font-bold text-slate-900">{listing.title}</h2>
            {(listing.organization || listing.owner_org_name) && (
              <p className="text-[13px] text-slate-500 mt-0.5">
                via {listing.organization || listing.owner_org_name}
              </p>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { label: 'Units', value: listing.quantity || 1 },
              { label: 'Est. Waste Diverted', value: `${eWaste} lbs` },
              { label: 'Category', value: listing.category || 'General' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                <div className="text-[14px] font-bold text-blue-700 truncate">{value}</div>
                <div className="text-[10px] text-slate-500 font-medium mt-0.5">{label}</div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-xl text-[14px]"
          >
            Close Certificate
          </button>
        </div>
      </div>
    </Modal>
  );
}
