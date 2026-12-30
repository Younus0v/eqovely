import BrandLogo from '../../components/BrandLogo';
import { IconEmail } from '../../components/Icons';

export default function Footer({ onPrivacy, onTerms, onSafety, onContact }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-[#111827] text-white pt-10 pb-20 sm:pb-10 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 max-w-sm">
            <div className="flex items-center gap-2 mb-2.5">
              <BrandLogo size={26} className="ring-1 ring-white/25 rounded-[7px]" />
              <span className="font-display text-[16px] font-bold tracking-tight">Eqovely</span>
            </div>
            <p className="text-gray-400 text-[13px] leading-relaxed mb-2">
              Free surplus marketplace connecting usable equipment, furniture, books, and supplies directly with
              schools, nonprofits, and communities.
            </p>
            <p className="text-gray-500 text-[12px]">
              Founded by <span className="text-gray-300 font-medium">Younus Hassen Abdulkadir</span>
            </p>
          </div>

          <div className="md:col-span-4 grid grid-cols-2 gap-x-6 gap-y-2 text-[12.5px]">
            <a href="#catalog-preview" className="text-gray-400 hover:text-white transition-colors">
              Marketplace
            </a>
            <a href="#how-it-works" className="text-gray-400 hover:text-white transition-colors">
              How it works
            </a>
            <a href="#mission" className="text-gray-400 hover:text-white transition-colors">
              Mission
            </a>
            {onSafety && (
              <button type="button" onClick={onSafety} className="text-gray-400 hover:text-white transition-colors text-left">
                Safety policy
              </button>
            )}
            <button type="button" onClick={onPrivacy} className="text-gray-400 hover:text-white transition-colors text-left">
              Privacy Policy
            </button>
            {onTerms && (
              <button type="button" onClick={onTerms} className="text-gray-400 hover:text-white transition-colors text-left">
                Terms &amp; Waiver
              </button>
            )}
            <button type="button" onClick={onContact} className="text-gray-400 hover:text-white transition-colors text-left">
              Contact
            </button>
          </div>

          <div className="md:col-span-3">
            <p className="text-[11.5px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Direct Contact
            </p>
            <a
              href="mailto:eqovely@gmail.com"
              className="inline-flex items-center gap-2 text-white hover:text-gray-300 transition-colors text-[13px] font-medium"
            >
              <IconEmail className="w-4 h-4 text-gray-400" />
              eqovely@gmail.com
            </a>
            <p className="text-[11.5px] text-gray-500 mt-2.5 leading-relaxed">
              Essential session storage and cookieless analytics only. Zero ad trackers.
            </p>
          </div>
        </div>

        {/* Dedicated bottom feedback bar */}
        <div className="mt-8 rounded-xl bg-white/[0.05] border border-white/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[13px] text-gray-300">
            Have feedback, ideas, or found a bug?{' '}
            <span className="font-semibold text-white">Contact eqovely@gmail.com for feedback.</span>
          </p>
          <a
            href="mailto:eqovely@gmail.com?subject=Eqovely%20Feedback"
            className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-gray-100 text-[#111827] text-[12.5px] font-semibold px-3.5 py-2 rounded-lg transition-colors shrink-0"
          >
            <IconEmail className="w-3.5 h-3.5" />
            Send feedback
          </a>
        </div>

        <div className="border-t border-gray-800 mt-7 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-gray-500">
          <p>&copy; {year} Eqovely. Founded by Younus Hassen Abdulkadir.</p>
          <p>Items transferred as-is directly between community members.</p>
        </div>
      </div>
    </footer>
  );
}
