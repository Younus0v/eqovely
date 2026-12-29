import { IconEmail, IconLink } from '../../components/Icons';

export default function Footer({ onPrivacy, onTerms, onContact }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-slate-900 text-white py-14">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row items-start justify-between gap-10">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-7 h-7 bg-blue-500 rounded-lg flex items-center justify-center text-white">
                <IconLink />
              </div>
              <span className="font-semibold tracking-tight">Eqovely</span>
            </div>
            <p className="text-slate-400 text-[13px] leading-relaxed mb-3">
              Bridging the global resource gap by connecting surplus resources directly to the communities who need them.
            </p>
            <p className="text-slate-500 text-[12px]">
              Founded by <span className="text-slate-300 font-medium">Younus Hassen Abdulkadir</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-16 gap-y-3">
            <a href="#how-it-works" className="text-[13px] text-slate-400 hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#mission" className="text-[13px] text-slate-400 hover:text-white transition-colors">
              Mission
            </a>
            <a href="#impact" className="text-[13px] text-slate-400 hover:text-white transition-colors">
              Live Impact
            </a>
            <button type="button" onClick={onPrivacy} className="text-[13px] text-slate-400 hover:text-white transition-colors text-left">
              Privacy Policy
            </button>
            {onTerms && (
              <button type="button" onClick={onTerms} className="text-[13px] text-slate-400 hover:text-white transition-colors text-left">
                Terms of Service
              </button>
            )}
            <button type="button" onClick={onContact} className="text-[13px] text-slate-400 hover:text-white transition-colors text-left">
              Contact Us
            </button>
          </div>

          <div>
            <p className="text-[12px] text-slate-500 mb-2">Get in touch</p>
            <a
              href="mailto:eqovely@gmail.com"
              className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-[13px] font-medium"
            >
              <IconEmail className="w-4 h-4" />
              eqovely@gmail.com
            </a>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[12px] text-slate-500">
            &copy; {year} Eqovely. All rights reserved. Founded by Younus Hassen Abdulkadir.
          </p>
          <p className="text-[12px] text-slate-500">
            Built so access to resources doesn&apos;t depend on geography.
          </p>
        </div>
      </div>
    </footer>
  );
}
