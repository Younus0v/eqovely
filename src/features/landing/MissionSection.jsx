import { CATEGORIES, CATEGORY_COLORS, PROHIBITED_ITEMS } from '../../lib/constants';
import { IconCheck, IconShield } from '../../components/Icons';

export default function MissionSection({ onSafety }) {
  return (
    <section id="mission" className="py-20 bg-[#EBF3F0] border-b border-[#DCE3DF] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Founder's note */}
          <div className="lg:col-span-6">
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#0B4F3F] mb-1.5">
              Our mission
            </p>
            <h2 className="font-display text-[30px] sm:text-[36px] font-bold text-[#10201B] tracking-[-0.025em] mb-4">
              Why Eqovely exists
            </h2>
            <div className="space-y-4 text-[15px] text-[#2B3E37] leading-[1.7] max-w-[58ch]">
              <p>
                A school struggling with broken computers often sits two miles from an office upgrading perfectly
                good laptops. A community library runs short on desks and books while a warehouse across town clears
                out its inventory.
              </p>
              <p>
                The resources already exist — they just lack a direct, accountable bridge. Eqovely is built so
                donors can move working surplus straight to schools, nonprofits, and individuals who can put it to
                use immediately, with strict privacy and verified handoffs.
              </p>
            </div>

            <div className="mt-7 pt-6 border-t border-[#CBE0D7] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#0B4F3F] text-white font-display font-bold flex items-center justify-center text-[16px] shadow-xs">
                Y
              </div>
              <div>
                <p className="font-semibold text-[#10201B] text-[14.5px]">Younus Hassen Abdulkadir</p>
                <p className="text-[#465B54] text-[12.5px]">Founder, Eqovely</p>
              </div>
            </div>
          </div>

          {/* Safety & Prohibited Items Charter */}
          <div id="safety" className="lg:col-span-6 scroll-mt-24">
            <div className="bg-white border border-[#DCE3DF] rounded-2xl p-6 sm:p-7 shadow-xs">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#EBF3F0] text-[#0B4F3F] flex items-center justify-center shrink-0">
                  <IconShield className="w-4 h-4" />
                </div>
                <h3 className="font-display text-[20px] font-bold text-[#10201B]">
                  Strict Safety &amp; Scope Policy
                </h3>
              </div>
              <p className="text-[13.5px] text-[#465B54] leading-relaxed mb-5">
                To keep exchanges safe and clear for every participant, Eqovely exclusively supports durable,
                non-regulated physical goods transferred as-is.
              </p>

              <div className="mb-5">
                <p className="text-[12px] font-bold text-[#10201B] mb-2">Accepted categories</p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <span
                      key={cat}
                      className={`inline-flex items-center gap-1 text-[12px] font-medium border px-2.5 py-1 rounded-md ${
                        CATEGORY_COLORS[cat] || CATEGORY_COLORS.Other
                      }`}
                    >
                      <IconCheck className="w-3 h-3" /> {cat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#EDF2EF] pt-4">
                <p className="text-[12px] font-bold text-rose-900 mb-2">Strictly prohibited</p>
                <ul className="space-y-1.5 text-[12.5px] text-[#465B54] list-disc pl-4 mb-4">
                  {PROHIBITED_ITEMS.slice(0, 4).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {onSafety && (
                  <button
                    type="button"
                    onClick={onSafety}
                    className="text-[13px] font-semibold text-[#0B4F3F] underline hover:text-[#083A2E] transition-colors"
                  >
                    Read complete safety &amp; prohibited items guide
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
