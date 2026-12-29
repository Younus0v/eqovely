import { IconEmail } from '../../components/Icons';

export default function Footer({ onPrivacy, onTerms, onSafety, onContact }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-[#141619] text-white py-14 border-t border-zinc-800">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 max-w-sm">
            <div className="flex items-center gap-2.5 mb-3.5">
              <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center">
                <img src="/eqovely.png" alt="Eqovely" className="w-full h-full object-contain" />
              </div>
              <span className="font-display text-[17px] font-bold tracking-tight">Eqovely</span>
            </div>
            <p className="text-zinc-400 text-[13.5px] leading-relaxed mb-3">
              Connecting usable surplus equipment, furniture, books, and supplies directly with schools, nonprofits,
              and communities.
            </p>
            <p className="text-zinc-500 text-[12px]">
              Founded by <span className="text-zinc-300 font-medium">Younus Hassen Abdulkadir</span>
            </p>
          </div>

          <div className="md:col-span-4 grid grid-cols-2 gap-x-8 gap-y-2.5 text-[13px]">
            <a href="#catalog-preview" className="text-zinc-400 hover:text-white transition-colors">
              Catalog
            </a>
            <a href="#how-it-works" className="text-zinc-400 hover:text-white transition-colors">
              How it works
            </a>
            <a href="#mission" className="text-zinc-400 hover:text-white transition-colors">
              Mission
            </a>
            <a href="#impact" className="text-zinc-400 hover:text-white transition-colors">
              Live ledger
            </a>
            {onSafety && (
              <button type="button" onClick={onSafety} className="text-zinc-400 hover:text-white transition-colors text-left">
                Prohibited items
              </button>
            )}
            <button type="button" onClick={onPrivacy} className="text-zinc-400 hover:text-white transition-colors text-left">
              Privacy Policy
            </button>
            {onTerms && (
              <button type="button" onClick={onTerms} className="text-zinc-400 hover:text-white transition-colors text-left">
                Terms &amp; Waiver
              </button>
            )}
            <button type="button" onClick={onContact} className="text-zinc-400 hover:text-white transition-colors text-left">
              Contact
            </button>
          </div>

          <div className="md:col-span-3">
            <p className="text-[12px] text-zinc-500 mb-2">Direct contact</p>
            <a
              href="mailto:eqovely@gmail.com"
              className="inline-flex items-center gap-2 text-white hover:text-[#DC2626] transition-colors text-[13.5px] font-medium"
            >
              <IconEmail className="w-4 h-4" />
              eqovely@gmail.com
            </a>
            <p className="text-[11.5px] text-zinc-500 mt-3 leading-relaxed">
              Essential session storage and cookieless aggregate analytics only. Zero advertising trackers.
            </p>
          </div>
        </div>

        <div className="border-t border-zinc-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-zinc-500">
          <p>&copy; {year} Eqovely. Founded by Younus Hassen Abdulkadir.</p>
          <p>Items transferred as-is directly between community members.</p>
        </div>
      </div>
    </footer>
  );
}
