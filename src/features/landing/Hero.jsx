import { useEffect, useState } from 'react';
import { IconArrow, IconCheck, IconMapPin, IconPlus, IconShield } from '../../components/Icons';
import { fetchListingPreview, fetchPlatformImpactStats } from '../../lib/api';

export default function Hero({ onBrowse, onDonate }) {
  const [featured, setFeatured] = useState(null);
  const [stats, setStats] = useState({ availableCount: null, transferredCount: null });
  const [demoRole, setDemoRole] = useState('recipient'); // 'recipient' | 'donor'
  const [demoVerified, setDemoVerified] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchListingPreview(1), fetchPlatformImpactStats()])
      .then(([items, s]) => {
        if (!active) return;
        if (items && items.length > 0) setFeatured(items[0]);
        setStats(s);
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
    <section id="hero" className="bg-[#F8F9FA] pt-24 pb-16 sm:pt-28 sm:pb-20 border-b border-[#DDE2E7]">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left editorial column */}
          <div className="lg:col-span-7 pt-1">
            <h1 className="font-display text-[38px] sm:text-[52px] lg:text-[56px] font-extrabold text-[#141619] leading-[1.06] tracking-[-0.03em] mb-5">
              Useful surplus shouldn&apos;t sit in storage while schools go without.
            </h1>

            <p className="text-[16px] sm:text-[17px] text-[#596470] max-w-[58ch] leading-[1.6] mb-8">
              Eqovely connects businesses, labs, and individuals who have working equipment, furniture, books,
              and supplies directly with schools, nonprofits, and community members — free of charge, with every
              physical handoff confirmed by a private 6-digit PIN.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-10">
              <button
                type="button"
                onClick={onBrowse}
                className="inline-flex items-center gap-2 bg-[#141619] hover:bg-[#272B30] text-white font-semibold px-6 py-3.5 rounded-lg transition-colors text-[14.5px]"
              >
                Browse available items
                <IconArrow />
              </button>
              <button
                type="button"
                onClick={onDonate}
                className="inline-flex items-center gap-2 bg-white border border-[#DDE2E7] hover:border-[#141619] text-[#141619] font-semibold px-6 py-3.5 rounded-lg transition-colors text-[14.5px]"
              >
                <IconPlus /> List surplus
              </button>
            </div>

            {/* Compact factual ledger strip */}
            <div className="grid grid-cols-3 border-t border-[#DDE2E7] pt-6 gap-4 max-w-lg">
              <div>
                <div className="font-display text-[22px] font-bold text-[#141619] tabular-nums">
                  {stats.availableCount === null ? '—' : stats.availableCount.toLocaleString()}
                </div>
                <div className="text-[12.5px] text-[#596470] mt-0.5">Available right now</div>
              </div>
              <div>
                <div className="font-display text-[22px] font-bold text-[#141619] tabular-nums">
                  {stats.transferredCount === null ? '—' : stats.transferredCount.toLocaleString()}
                </div>
                <div className="text-[12.5px] text-[#596470] mt-0.5">Verified handoffs</div>
              </div>
              <div>
                <div className="font-display text-[22px] font-bold text-[#141619]">$0</div>
                <div className="text-[12.5px] text-[#596470] mt-0.5">Fees for both sides</div>
              </div>
            </div>
          </div>

          {/* Right column: Live Handoff Manifest & Interactive 6-Digit PIN Demo */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-[#DDE2E7] rounded-xl shadow-[0_8px_24px_rgba(20,22,25,0.06)] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#141619] text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#DC2626]" aria-hidden="true" />
                  <span className="text-[12.5px] font-semibold tracking-tight">
                    Transfer Manifest
                  </span>
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  {featured ? 'LIVE LISTING' : 'SAMPLE PREVIEW'}
                </span>
              </div>

              {/* Item summary */}
              <div className="p-5 border-b border-[#EEF1F4]">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h2 className="font-display text-[17px] font-bold text-[#141619] leading-snug">
                    {demoTitle}
                  </h2>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded bg-[#EEF1F4] text-[#141619] shrink-0">
                    {demoCategory}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#596470]">
                  <span className="inline-flex items-center gap-1">
                    <IconMapPin /> {demoLocation}
                  </span>
                  <span className="font-mono text-[12px] text-[#141619] tabular-nums">
                    Qty {demoQty}
                  </span>
                  <span>{featured?.pickup_method || 'Local Pickup'}</span>
                </div>
              </div>

              {/* Interactive two-key handoff walkthrough */}
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-[12.5px] font-semibold text-[#141619] inline-flex items-center gap-1.5">
                    <IconShield className="w-4 h-4 text-[#DC2626]" />
                    How PIN handoff works
                  </span>
                  <div className="inline-flex rounded-lg border border-[#DDE2E7] p-0.5 bg-[#F8F9FA]" role="tablist" aria-label="Handoff perspective">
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
                          ? 'bg-[#141619] text-white'
                          : 'text-[#596470] hover:text-[#141619]'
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
                          ? 'bg-[#141619] text-white'
                          : 'text-[#596470] hover:text-[#141619]'
                      }`}
                    >
                      Donor
                    </button>
                  </div>
                </div>

                {demoRole === 'recipient' ? (
                  <div>
                    <p className="text-[12.5px] text-[#596470] leading-relaxed mb-3.5">
                      Claiming generates a private 6-digit code held server-side. Only the recipient sees it until
                      they inspect the items in person.
                    </p>
                    <div className="grid grid-cols-6 gap-1.5 mb-3" aria-label="Sample 6-digit pickup code 482910">
                      {demoPin.map((digit, i) => (
                        <div
                          key={i}
                          className="h-11 bg-[#F8F9FA] border border-[#141619] rounded-lg flex items-center justify-center font-mono text-[19px] font-bold text-[#141619] tabular-nums"
                        >
                          {digit}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDemoRole('donor')}
                      className="w-full text-[12.5px] font-semibold text-[#141619] bg-[#EEF1F4] hover:bg-[#DDE2E7] py-2 rounded-lg transition-colors"
                    >
                      See donor verification at pickup
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-[12.5px] text-[#596470] leading-relaxed mb-3.5">
                      At meetup, the recipient reads their code aloud. The donor enters it to record a verified
                      transfer on both profiles.
                    </p>
                    {demoVerified ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 flex items-center gap-2.5 text-emerald-900">
                        <span className="w-6 h-6 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
                          <IconCheck className="w-3.5 h-3.5" />
                        </span>
                        <div className="text-[12.5px]">
                          <strong className="block">Handoff confirmed</strong>
                          <span className="text-emerald-800">Impact record issued to both sides.</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <div className="flex-1 bg-[#F8F9FA] border border-[#DDE2E7] rounded-lg px-3 py-2 font-mono text-[15px] font-bold tracking-[0.25em] text-[#141619] text-center tabular-nums">
                          482910
                        </div>
                        <button
                          type="button"
                          onClick={() => setDemoVerified(true)}
                          className="bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[12.5px] font-semibold px-4 py-2 rounded-lg transition-colors shrink-0"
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
