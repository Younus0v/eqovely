import { useEffect, useRef, useState } from 'react';
import Modal from '../../components/Modal';
import BrandLogo from '../../components/BrandLogo';
import {
  IconAward,
  IconCheck,
  IconCopy,
  IconLoader,
  IconShield,
  IconX,
} from '../../components/Icons';
import { verifyTransferPin } from '../../lib/api';
import { copyToClipboard } from '../../lib/format';
import { trackEvent } from '../../lib/analytics';

export function RecipientPinModal({ pin, listing, onClose }) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);
  const digits = String(pin || '').padStart(6, '0').split('');

  useEffect(() => {
    return () => clearTimeout(copyTimerRef.current);
  }, []);

  const handleCopy = async () => {
    const ok = await copyToClipboard(String(pin || ''));
    if (!ok) return;
    setCopied(true);
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal open onClose={onClose} labelledBy="pin-modal-title" className="w-full max-w-sm">
      <div className="relative bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl p-7 text-center">
        <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center mx-auto mb-4 text-emerald-700">
          <IconCheck className="w-6 h-6" />
        </div>

        <h1 id="pin-modal-title" className="text-[20px] font-bold text-[#141619] mb-1.5">
          Item Claimed
        </h1>
        <p className="text-[13px] text-[#596470] mb-6 leading-relaxed">
          Share this 6-digit PIN with{' '}
          <strong className="text-[#141619]">
            {listing?.owner_org_name || listing?.owner_username || 'the donor'}
          </strong>{' '}
          only in person after inspecting <strong className="text-[#141619]">&ldquo;{listing?.title}&rdquo;</strong>.
        </p>

        <div className="flex items-center justify-center gap-1.5 mb-2.5" aria-label={`Your pickup PIN is ${pin}`}>
          {digits.map((d, i) => (
            <div
              key={i}
              className="w-10 h-12 bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg flex items-center justify-center text-[22px] font-mono font-bold text-[#111827] tabular-nums select-none"
            >
              {d}
            </div>
          ))}
        </div>
        <p className="text-[11.5px] text-[#6B7280] mb-5">
          Only you can see this PIN. View it anytime under Claimed Items.
        </p>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] text-white font-semibold py-2.5 rounded-lg transition-colors mb-2.5 text-[13.5px]"
        >
          {copied ? (
            <>
              <IconCheck /> Copied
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
          className="w-full text-[13px] font-medium text-[#596470] hover:text-[#141619] py-2"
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
  const closeTimerRef = useRef(null);
  const verifiedResultRef = useRef(null);
  const notifiedRef = useRef(false);

  useEffect(() => {
    return () => clearTimeout(closeTimerRef.current);
  }, []);

  const finishAndClose = () => {
    clearTimeout(closeTimerRef.current);
    if (verifiedResultRef.current && !notifiedRef.current) {
      notifiedRef.current = true;
      onVerified?.(listing.id, verifiedResultRef.current);
    }
    onClose();
  };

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
      trackEvent('transfer_verified', { category: listing.category || 'Other' });
      verifiedResultRef.current = result;
      setSuccess(true);
      closeTimerRef.current = setTimeout(() => {
        finishAndClose();
      }, 1300);
    } catch (err) {
      setError(err.message || 'Verification failed. Check the digits and try again.');
      if (err.details?.locked) setLocked(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={finishAndClose} labelledBy="verify-pin-title" className="w-full max-w-sm">
      <div className="relative bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl p-7">
        <button
          type="button"
          onClick={finishAndClose}
          aria-label="Close PIN verification dialog"
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-lg text-[#596470] hover:bg-[#EEF1F4]"
        >
          <IconX />
        </button>

        <div className="w-11 h-11 bg-[#EEF1F4] rounded-xl flex items-center justify-center mb-4 text-[#141619]">
          <IconShield className="w-5 h-5" />
        </div>

        <h1 id="verify-pin-title" className="text-xl font-bold text-[#141619] mb-1">
          Verify Handoff PIN
        </h1>
        <p className="text-[13px] text-[#596470] mb-5 leading-relaxed">
          Enter the 6-digit code from the user who claimed{' '}
          <strong className="text-[#141619]">{listing.title}</strong> to close the listing and record the verified
          handoff on both accounts.
        </p>

        {success ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center">
            <div className="w-10 h-10 bg-emerald-700 rounded-full flex items-center justify-center mx-auto mb-3 text-white">
              <IconCheck />
            </div>
            <p className="text-[14px] font-bold text-emerald-900">Transfer Verified</p>
            <p className="text-[12px] text-emerald-800 mt-1">
              Listing closed and verified handoff recorded on both accounts.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 text-[13px] text-red-800">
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
                className="w-full text-center font-mono text-3xl font-bold tracking-[0.35em] bg-[#F9FAFB] border-2 border-[#E5E7EB] focus:border-[#111827] rounded-xl px-4 py-3.5 focus:outline-none text-[#111827] tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={loading || locked || pinInput.length < 6}
              className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg text-[13.5px] transition-colors"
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

            <p className="text-[11.5px] text-[#596470] text-center">
              Checked server-side. Locks automatically after 5 failed attempts.
            </p>
          </form>
        )}
      </div>
    </Modal>
  );
}

export function CertificateModal({ listing, onClose }) {
  const date = new Date(listing.updated_at || listing.created_at || Date.now()).toLocaleDateString(
    'en-US',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  return (
    <Modal open onClose={onClose} labelledBy="cert-title" className="w-full max-w-lg">
      <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl overflow-hidden">
        <div className="bg-[#111827] px-6 py-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BrandLogo size={26} className="ring-1 ring-white/25 rounded-[7px]" />
              <span className="font-display font-bold text-[14.5px]">Eqovely Transfer Record</span>
            </div>
            <IconAward className="w-5 h-5 text-gray-300" />
          </div>
          <h1 id="cert-title" className="text-xl font-bold">
            Resource Transfer Verified
          </h1>
          <p className="text-gray-400 text-[12.5px] mt-0.5">{date}</p>
        </div>

        <div className="px-7 py-6">
          <div className="bg-[#F8F9FA] border border-[#DDE2E7] rounded-xl p-4 mb-5 space-y-1">
            <h2 className="text-lg font-bold text-[#141619]">{listing.title}</h2>
            {(listing.organization || listing.owner_org_name || listing.owner_username) && (
              <p className="text-[13px] text-[#596470]">
                From (Donor):{' '}
                <strong className="text-[#111827]">
                  {listing.organization || listing.owner_org_name || listing.owner_username}
                </strong>
              </p>
            )}
            {listing.claimer_name && (
              <p className="text-[13px] text-[#596470]">
                To (Recipient): <strong className="text-[#111827]">{listing.claimer_name}</strong>
              </p>
            )}
            <p className="text-[11.5px] font-medium text-emerald-700 pt-0.5">
              Verified via 6-digit pickup code
            </p>
          </div>
          <div className="grid grid-cols-3 border border-[#DDE2E7] rounded-xl divide-x divide-[#DDE2E7] mb-6">
            {[
              { label: 'Units', value: listing.quantity || 1 },
              { label: 'Condition', value: listing.condition || 'Good' },
              { label: 'Category', value: listing.category || 'General' },
            ].map(({ label, value }) => (
              <div key={label} className="p-3.5 text-center">
                <div className="text-[14px] font-bold text-[#141619] tabular-nums truncate">{value}</div>
                <div className="text-[11px] text-[#596470] mt-0.5">{label}</div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-[#111827] hover:bg-[#1F2937] text-white font-semibold py-2.5 rounded-lg text-[13.5px]"
          >
            Close Record
          </button>
        </div>
      </div>
    </Modal>
  );
}
