import { useState } from 'react';
import { IconArrow, IconCheck, IconPlus, IconShield } from '../../components/Icons';

export default function Hero({ onBrowse, onDonate }) {
  const [demoRole, setDemoRole] = useState('recipient');
  const [demoVerified, setDemoVerified] = useState(false);
  const demoPin = ['4', '8', '2', '9', '1', '0'];

  return (
    <section id="hero" className="bg-white border-b border-[#E5E7EB] pt-20 pb-8 sm:pt-22 sm:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left clean headline & CTAs */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#2563EB] bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-0.5 rounded-full mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
              Free surplus redistribution marketplace
            </div>

            <h1 className="font-display text-[28px] sm:text-[36px] font-bold text-[#111827] leading-[1.15] tracking-[-0.025em] mb-3">
              Direct, free surplus equipment for schools, nonprofits, and communities.
            </h1>

            <p className="text-[14.5px] text-[#4B5563] max-w-[56ch] leading-relaxed mb-5">
              List working electronics, furniture, books, and supplies in two minutes — or claim available items near
              you with zero fees and in-person 6-digit PIN verification.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 mb-5">
              <button
                type="button"
                onClick={onBrowse}
                className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-4 py-2.5 rounded-lg transition-colors text-[13.5px]"
              >
                Browse marketplace
                <IconArrow className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onDonate}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F3F4F6] text-[#111827] border border-[#D1D5DB] font-semibold px-4 py-2.5 rounded-lg transition-colors text-[13.5px]"
              >
                <IconPlus className="w-3.5 h-3.5" /> List an item free
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12.5px] text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5">
                <IconCheck className="w-3.5 h-3.5 text-[#2563EB]" /> 100% free — zero fees
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IconCheck className="w-3.5 h-3.5 text-[#2563EB]" /> 6-digit PIN pickup escrow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IconCheck className="w-3.5 h-3.5 text-[#2563EB]" /> Private contacts until claimed
              </span>
            </div>
          </div>

          {/* Right compact interactive PIN escrow widget */}
          <div className="lg:col-span-5">
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[12.5px] font-semibold text-[#111827] inline-flex items-center gap-1.5">
                  <IconShield className="w-4 h-4 text-[#2563EB]" />
                  Verified 6-Digit PIN Handoff
                </span>
                <div
                  className="inline-flex rounded-lg border border-[#E5E7EB] p-0.5 bg-white"
                  role="tablist"
                  aria-label="Handoff perspective"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={demoRole === 'recipient'}
                    onClick={() => {
                      setDemoRole('recipient');
                      setDemoVerified(false);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                      demoRole === 'recipient'
                        ? 'bg-[#111827] text-white'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    Recipient
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={demoRole === 'donor'}
                    onClick={() => setDemoRole('donor')}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                      demoRole === 'donor'
                        ? 'bg-[#111827] text-white'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    Donor
                  </button>
                </div>
              </div>

              {demoRole === 'recipient' ? (
                <div>
                  <p className="text-[12.5px] text-[#4B5563] leading-relaxed mb-3">
                    Claiming reserves an item for 7 days and issues a private 6-digit pickup PIN visible only to the
                    recipient.
                  </p>
                  <div className="grid grid-cols-6 gap-1.5 mb-3" aria-label="Sample 6-digit pickup code 482910">
                    {demoPin.map((digit, i) => (
                      <div
                        key={i}
                        className="h-9 bg-white border border-[#D1D5DB] rounded-lg flex items-center justify-center font-mono text-[16px] font-bold text-[#111827] tabular-nums"
                      >
                        {digit}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDemoRole('donor')}
                    className="w-full text-[12px] font-semibold text-[#2563EB] bg-white hover:bg-[#EFF6FF] border border-[#E5E7EB] py-1.5 rounded-lg transition-colors"
                  >
                    See donor verification step →
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-[12.5px] text-[#4B5563] leading-relaxed mb-3">
                    At pickup, the recipient shares their PIN after inspecting the item. The donor verifies it to close
                    the transfer.
                  </p>
                  {demoVerified ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2 text-emerald-900 text-[12.5px]">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <IconCheck className="w-3 h-3" />
                      </span>
                      <span>
                        <strong>Handoff confirmed</strong> — transfer receipt issued.
                      </span>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <div className="flex-1 bg-white border border-[#D1D5DB] rounded-lg px-3 py-1.5 font-mono text-[14px] font-bold tracking-[0.25em] text-[#111827] text-center tabular-nums">
                        482910
                      </div>
                      <button
                        type="button"
                        onClick={() => setDemoVerified(true)}
                        className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-semibold px-3.5 py-1.5 rounded-lg transition-colors shrink-0"
                      >
                        Verify PIN
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
