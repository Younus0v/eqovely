import { CATEGORIES, PROHIBITED_ITEMS } from '../../lib/constants';
import { IconCheck, IconShield } from '../../components/Icons';

export default function MissionSection({ onSafety }) {
  return (
    <section id="mission" className="py-20 bg-white border-b border-[#DDE2E7] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Founder's note */}
          <div className="lg:col-span-6">
            <h2 className="font-display text-[30px] sm:text-[36px] font-bold text-[#141619] tracking-[-0.025em] mb-4">
              Why Eqovely exists
            </h2>
            <div className="space-y-4 text-[15px] text-[#374151] leading-[1.68] max-w-[60ch]">
              <p>
                A school struggling with broken computers often sits two miles from an office upgrading perfectly
                good laptops. A community library runs short on desks and books while a warehouse across town clears
                out its inventory.
              </p>
              <p>
                The resources already exist — they just lack a direct, accountable bridge. Eqovely is built so
                donors can move working surplus straight to schools, nonprofits, and individuals who can put it to
                use immediately, with row-level privacy and verified handoffs.
              </p>
            </div>

            <div className="mt-7 pt-6 border-t border-[#DDE2E7] flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#141619] text-white font-display font-bold flex items-center justify-center text-[15px]">
                Y
              </div>
              <div>
                <p className="font-semibold text-[#141619] text-[14px]">Younus Hassen Abdulkadir</p>
                <p className="text-[#596470] text-[12.5px]">Founder, Eqovely</p>
              </div>
            </div>
          </div>

          {/* Safety & Prohibited Items Charter */}
          <div id="safety" className="lg:col-span-6 scroll-mt-24">
            <div className="bg-[#F8F9FA] border border-[#DDE2E7] rounded-xl p-6 sm:p-7">
              <div className="flex items-center gap-2.5 mb-3">
                <IconShield className="w-5 h-5 text-[#DC2626]" />
                <h3 className="font-display text-[20px] font-bold text-[#141619]">
                  Strict Safety &amp; Scope Policy
                </h3>
              </div>
              <p className="text-[13.5px] text-[#596470] leading-relaxed mb-5">
                To keep exchanges safe and clear for every participant, Eqovely exclusively supports durable,
                non-regulated physical goods transferred as-is.
              </p>

              <div className="mb-5">
                <p className="text-[12px] font-semibold text-[#141619] mb-2">Accepted categories</p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1 text-[12px] font-medium bg-white border border-[#DDE2E7] text-[#141619] px-2.5 py-1 rounded-md"
                    >
                      <IconCheck className="w-3 h-3 text-[#15803D]" /> {cat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#DDE2E7] pt-4">
                <p className="text-[12px] font-semibold text-[#991B1B] mb-2">Strictly prohibited</p>
                <ul className="space-y-1.5 text-[12.5px] text-[#596470] list-disc pl-4 mb-4">
                  {PROHIBITED_ITEMS.slice(0, 4).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {onSafety && (
                  <button
                    type="button"
                    onClick={onSafety}
                    className="text-[13px] font-semibold text-[#141619] underline hover:text-[#DC2626] transition-colors"
                  >
                    Read complete prohibited items policy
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
