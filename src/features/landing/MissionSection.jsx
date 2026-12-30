import { CATEGORIES, PROHIBITED_ITEMS } from '../../lib/constants';
import { IconCheck, IconShield } from '../../components/Icons';

export default function MissionSection({ onSafety }) {
  return (
    <section id="mission" className="py-12 bg-[#F7F8F9] border-b border-[#E5E7EB] scroll-mt-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Founder's note */}
          <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-xl p-6">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1">
              Mission
            </p>
            <h2 className="font-display text-[22px] font-bold text-[#111827] mb-3">
              Why Eqovely exists
            </h2>
            <div className="space-y-3 text-[13.5px] text-[#4B5563] leading-relaxed">
              <p>
                A school struggling with broken computers often sits two miles from an office upgrading perfectly
                good laptops. A community library runs short on desks and books while a warehouse clears out usable
                furniture.
              </p>
              <p>
                Eqovely gives donors and recipients a direct, free, accountable marketplace so working items go
                straight to people who will actually use them — with row-level privacy and verified PIN handoffs.
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-[#F3F4F6] flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#111827] text-white font-bold flex items-center justify-center text-[14px]">
                Y
              </div>
              <div>
                <p className="font-semibold text-[#111827] text-[13.5px]">Younus Hassen Abdulkadir</p>
                <p className="text-[#6B7280] text-[12px]">Founder, Eqovely</p>
              </div>
            </div>
          </div>

          {/* Safety & Prohibited Items Charter */}
          <div id="safety" className="lg:col-span-6 scroll-mt-20">
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
              <div className="flex items-center gap-2 mb-2">
                <IconShield className="w-4 h-4 text-[#111827]" />
                <h3 className="font-display text-[17px] font-bold text-[#111827]">
                  Safety &amp; Allowed Items Policy
                </h3>
              </div>
              <p className="text-[13px] text-[#6B7280] leading-relaxed mb-4">
                Eqovely strictly supports durable, non-regulated physical goods shared as-is.
              </p>

              <div className="mb-4">
                <p className="text-[11.5px] font-semibold text-[#374151] mb-2">Accepted categories</p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium bg-[#F3F4F6] border border-[#E5E7EB] text-[#374151] px-2 py-0.5 rounded-md"
                    >
                      <IconCheck className="w-3 h-3 text-[#111827]" /> {cat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#F3F4F6] pt-3.5">
                <p className="text-[11.5px] font-semibold text-red-700 mb-1.5">Strictly prohibited</p>
                <ul className="space-y-1 text-[12px] text-[#6B7280] list-disc pl-4 mb-3">
                  {PROHIBITED_ITEMS.slice(0, 4).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {onSafety && (
                  <button
                    type="button"
                    onClick={onSafety}
                    className="text-[12.5px] font-semibold text-[#111827] hover:underline"
                  >
                    Read complete safety policy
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
