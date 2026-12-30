import BrandLogo from '../../components/BrandLogo';
import { IconEmail } from '../../components/Icons';

export default function Footer({ onPrivacy, onTerms, onSafety, onContact }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-[#0A1F1A] text-white pt-14 pb-24 sm:pb-10 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 max-w-sm">
            <div className="flex items-center gap-2.5 mb-3.5">
              <BrandLogo size={34} className="ring-1 ring-white/15 rounded-[9px]" />
              <span className="font-display text-[18px] font-bold tracking-tight">Eqovely</span>
            </div>
            <p className="text-[#B4CBC3] text-[13.5px] leading-relaxed mb-3">
              Connecting usable surplus equipment, furniture, books, and supplies directly with schools, nonprofits,
              and communities — completely free.
            </p>
            <p className="text-[#7FA095] text-[12px]">
              Founded by <span className="text-[#D3E5DE] font-medium">Younus Hassen Abdulkadir</span>
            </p>
          </div>

          <div className="md:col-span-4 grid grid-cols-2 gap-x-8 gap-y-2.5 text-[13px]">
            <a href="#catalog-preview" className="text-[#B4CBC3] hover:text-white transition-colors">
              Catalog
            </a>
            <a href="#how-it-works" className="text-[#B4CBC3] hover:text-white transition-colors">
              How it works
            </a>
            <a href="#mission" className="text-[#B4CBC3] hover:text-white transition-colors">
              Mission
            </a>
            {onSafety && (
              <button type="button" onClick={onSafety} className="text-[#B4CBC3] hover:text-white transition-colors text-left">
                Safety &amp; prohibited items
              </button>
            )}
            <button type="button" onClick={onPrivacy} className="text-[#B4CBC3] hover:text-white transition-colors text-left">
              Privacy Policy
            </button>
            {onTerms && (
              <button type="button" onClick={onTerms} className="text-[#B4CBC3] hover:text-white transition-colors text-left">
                Terms &amp; Waiver
              </button>
            )}
            <button type="button" onClick={onContact} className="text-[#B4CBC3] hover:text-white transition-colors text-left">
              Contact
            </button>
          </div>

          <div className="md:col-span-3">
            <p className="text-[12px] font-semibold text-[#A7F3D0] mb-2">Direct contact</p>
            <a
              href="mailto:eqovely@gmail.com"
              className="inline-flex items-center gap-2 text-white hover:text-[#FCD34D] transition-colors text-[13.5px] font-semibold"
            >
              <IconEmail className="w-4 h-4 text-[#34D399]" />
              eqovely@gmail.com
            </a>
            <p className="text-[11.5px] text-[#7FA095] mt-3 leading-relaxed">
              Essential session storage and cookieless analytics only. Zero advertising trackers.
            </p>
          </div>
        </div>

        {/* Dedicated bottom feedback bar */}
        <div className="mt-10 rounded-xl bg-white/[0.06] border border-white/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[13.5px] text-[#E2F1EB]">
            Have feedback, feature ideas, or spotted an issue?{' '}
            <span className="font-semibold text-white">Contact eqovely@gmail.com for feedback.</span>
          </p>
          <a
            href="mailto:eqovely@gmail.com?subject=Eqovely%20Feedback"
            className="inline-flex items-center justify-center gap-2 bg-[#F59E0B] hover:bg-[#D97706] text-[#10201B] text-[12.5px] font-semibold px-4 py-2 rounded-lg transition-colors shrink-0"
          >
            <IconEmail className="w-3.5 h-3.5" />
            Send feedback
          </a>
        </div>

        <div className="border-t border-white/10 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#7FA095]">
          <p>&copy; {year} Eqovely. Founded by Younus Hassen Abdulkadir.</p>
          <p>Items transferred as-is directly between community members.</p>
        </div>
      </div>
    </footer>
  );
}
