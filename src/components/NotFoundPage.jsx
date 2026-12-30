import BrandLogo from './BrandLogo';
import { IconArrow } from './Icons';

export default function NotFoundPage({ pathname = '', onGoHome }) {
  return (
    <div className="min-h-screen bg-[#F7F8F9] text-[#111827] flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-xs">
        <div className="flex justify-center mb-5">
          <BrandLogo size={44} />
        </div>

        <p className="font-mono text-[12px] font-bold uppercase tracking-widest text-[#6B7280] mb-1.5">
          Error 404
        </p>
        <h1 className="font-display text-[24px] font-bold text-[#111827] mb-2">
          Page not found
        </h1>
        <p className="text-[13.5px] text-[#6B7280] leading-relaxed mb-5">
          We couldn&apos;t find the page you were looking for
          {pathname && pathname !== '/' ? (
            <>
              {' '}
              at <code className="font-mono text-[12px] bg-[#F3F4F6] text-[#111827] px-1.5 py-0.5 rounded">{pathname}</code>
            </>
          ) : null}
          . It may have been moved or removed.
        </p>

        <button
          type="button"
          onClick={onGoHome}
          className="w-full inline-flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] text-white font-semibold py-2.5 px-4 rounded-lg text-[13.5px] transition-colors"
        >
          Back to Eqovely <IconArrow className="w-3.5 h-3.5" />
        </button>

        <p className="text-[11.5px] text-[#9CA3AF] mt-5">
          Need help? Email{' '}
          <a href="mailto:eqovely@gmail.com" className="text-[#374151] font-medium hover:underline">
            eqovely@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
