import { useEffect, useState } from 'react';
import { IconArrow, IconCheck, IconMapPin, IconPlus, IconShield } from '../../components/Icons';
import { fetchListingPreview } from '../../lib/api';

export default function Hero({ onBrowse, onDonate }) {
  const [featured, setFeatured] = useState(null);
  const [demoRole, setDemoRole] = useState('recipient'); // 'recipient' | 'donor'
  const [demoVerified, setDemoVerified] = useState(false);

  useEffect(() => {
    let active = true;
    fetchListingPreview(1)
      .then((items) => {
        if (active && items && items.length > 0) setFeatured(items[0]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const demoTitle = featured?.title || 'Dell Latitude Laptops (Lot of 10)';
  const demoCategory = featured?.category || 'Technology';
  const demoLocation = featured
    ? [featured.location, featured.country].filter(Boolean).join(', ')
    : 'Nairobi, Kenya';
  const demoQty = featured?.quantity || 10;
  const demoPin = ['4', '8', '2', '9', '1', '0'];

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-gradient-to-br from-[#0B4F3F] via-[#094335] to-[#062C23] pt-24 pb-16 sm:pt-28 sm:pb-20 text-white"
    >
      {/* Subtle architectural line grid for tactile depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left editorial column */}
          <div className="lg:col-span-7 pt-1">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-[#D1FAE5] text-[12px] font-semibold px-3 py-1 rounded-full mb-5">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" aria-hidden="true" />
              Free nonprofit surplus redistribution
            </div>

            <h1 className="font-display text-[36px] sm:text-[50px] lg:text-[54px] font-extrabold text-white leading-[1.06] tracking-[-0.03em] mb-5">
              Useful surplus shouldn&apos;t sit in storage while schools go without.
            </h1>

            <p className="text-[16px] sm:text-[17px] text-[#CDE3DB] max-w-[56ch] leading-[1.62] mb-8">
              Eqovely connects businesses, labs, and individuals who have working equipment, furniture, books,
              and supplies directly with schools, nonprofits, and community members — completely free, with every
              handoff verified in person using a private 6-digit PIN.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-10">
              <button
                type="button"
                onClick={onBrowse}
                className="inline-flex items-center gap-2 bg-white hover:bg-[#ECFDF5] text-[#0B4F3F] font-semibold px-6 py-3.5 rounded-xl transition-colors text-[14.5px] shadow-sm"
              >
                Browse available items
                <IconArrow />
              </button>
              <button
                type="button"
                onClick={onDonate}
                className="inline-flex items-center gap-2 bg-[#F59E0B] hover:bg-[#D97706] text-[#10201B] font-semibold px-6 py-3.5 rounded-xl transition-colors text-[14.5px]"
              >
                <IconPlus /> List surplus free
              </button>
            </div>

            {/* Platform guarantees strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-white/15 pt-6 gap-5 max-w-xl">
              <div>
                <div className="font-display text-[15px] font-bold text-[#A7F3D0]">100% free always</div>
                <div className="text-[12.5px] text-[#BBD7CD] mt-0.5 leading-snug">
                  No listing fees, no commissions, no middlemen.
                </div>
              </div>
              <div>
                <div className="font-display text-[15px] font-bold text-[#FCD34D]">6-digit PIN escrow</div>
                <div className="text-[12.5px] text-[#BBD7CD] mt-0.5 leading-snug">
                  Every physical handoff confirmed in person.
                </div>
              </div>
              <div>
                <div className="font-display text-[15px] font-bold text-white">Private by default</div>
                <div className="text-[12.5px] text-[#BBD7CD] mt-0.5 leading-snug">
                  Donor contact details stay hidden until claimed.
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Elevated Crisp White Transfer Manifest Card */}
          <div className="lg:col-span-5">
            <div className="bg-white text-[#10201B] border border-white/20 rounded-2xl shadow-[0_20px_50px_rgba(4,24,18,0.35)] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#083A2E] text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#34D399]" aria-hidden="true" />
                  <span className="text-[12.5px] font-semibold tracking-tight">
                    Transfer Manifest
                  </span>
                </div>
                <span className="font-mono text-[10.5px] text-[#A7F3D0] bg-white/10 px-2 py-0.5 rounded">
                  {featured ? 'LIVE LISTING' : 'INTERACTIVE DEMO'}
                </span>
              </div>

              <div className="p-5 bg-[#F6F7F4] border-b border-[#DCE3DF]">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h2 className="font-display text-[17px] font-bold text-[#10201B] leading-snug">
                    {demoTitle}
                  </h2>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-900 border border-sky-200 shrink-0">
                    {demoCategory}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#465B54]">
                  <span className="inline-flex items-center gap-1">
                    <IconMapPin /> {demoLocation}
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-[#0B4F3F] tabular-nums">
                    Qty {demoQty}
                  </span>
                  <span>{featured?.pickup_method || 'Local Pickup'}</span>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-[12.5px] font-semibold text-[#10201B] inline-flex items-center gap-1.5">
                    <IconShield className="w-4 h-4 text-[#0B4F3F]" />
                    How PIN handoff works
                  </span>
                  <div
                    className="inline-flex rounded-lg border border-[#DCE3DF] p-0.5 bg-[#F6F7F4]"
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
                      className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-md transition-colors ${
                        demoRole === 'recipient'
                          ? 'bg-[#0B4F3F] text-white'
                          : 'text-[#465B54] hover:text-[#10201B]'
                      }`}
                    >
                      Recipient
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={demoRole === 'donor'}
                      onClick={() => setDemoRole('donor')}
                      className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-md transition-colors ${
                        demoRole === 'donor'
                          ? 'bg-[#0B4F3F] text-white'
                          : 'text-[#465B54] hover:text-[#10201B]'
                      }`}
                    >
                      Donor
                    </button>
                  </div>
                </div>

                {demoRole === 'recipient' ? (
                  <div>
                    <p className="text-[12.5px] text-[#465B54] leading-relaxed mb-3.5">
                      Claiming generates a private 6-digit code held server-side. Only the recipient sees it until
                      they inspect the items in person.
                    </p>
                    <div className="grid grid-cols-6 gap-1.5 mb-3.5" aria-label="Sample 6-digit pickup code 482910">
                      {demoPin.map((digit, i) => (
                        <div
                          key={i}
                          className="h-11 bg-[#EBF3F0] border border-[#0B4F3F]/30 rounded-lg flex items-center justify-center font-mono text-[19px] font-bold text-[#0B4F3F] tabular-nums"
                        >
                          {digit}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDemoRole('donor')}
                      className="w-full text-[12.5px] font-semibold text-[#0B4F3F] bg-[#EBF3F0] hover:bg-[#DCECE5] py-2.5 rounded-lg transition-colors"
                    >
                      Try donor verification at pickup →
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-[12.5px] text-[#465B54] leading-relaxed mb-3.5">
                      At meetup, the recipient reads their code aloud. The donor enters it to close the handoff and
                      issue a verified transfer receipt.
                    </p>
                    {demoVerified ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-emerald-950">
                        <span className="w-6 h-6 rounded-full bg-[#0B4F3F] text-white flex items-center justify-center shrink-0">
                          <IconCheck className="w-3.5 h-3.5" />
                        </span>
                        <div className="text-[12.5px]">
                          <strong className="block">Handoff confirmed</strong>
                          <span className="text-emerald-800">Transfer receipt issued to both sides.</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <div className="flex-1 bg-[#F6F7F4] border border-[#DCE3DF] rounded-lg px-3 py-2 font-mono text-[15px] font-bold tracking-[0.25em] text-[#10201B] text-center tabular-nums">
                          482910
                        </div>
                        <button
                          type="button"
                          onClick={() => setDemoVerified(true)}
                          className="bg-[#0B4F3F] hover:bg-[#083A2E] text-white text-[12.5px] font-semibold px-4 py-2 rounded-lg transition-colors shrink-0"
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
      </div>
    </section>
  );
}
