import { IconArrow, IconPlus } from '../../components/Icons';

export default function Hero({ onBrowse, onDonate }) {
  return (
    <section id="hero" className="relative min-h-[88vh] flex items-center justify-center overflow-hidden bg-white pt-20 pb-16">
      <div
        className="absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(#334155 1px, transparent 1px), linear-gradient(90deg, #334155 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-40 -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-slate-100 rounded-full blur-3xl opacity-60 translate-x-1/2 translate-y-1/2 pointer-events-none" />

      <div className="relative max-w-4xl mx-auto px-6 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-4 py-1.5 mb-8">
          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
          <span className="text-[12px] font-semibold text-blue-600 tracking-wider uppercase">
            Nonprofit Surplus Redistribution
          </span>
        </div>

        <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight text-slate-900 leading-[1.06] mb-6">
          Surplus finds its{' '}
          <span className="relative inline-block">
            <span className="relative z-10 text-blue-600">purpose.</span>
            <span
              className="absolute inset-x-0 bottom-1 h-3 bg-blue-100 -z-0 rounded"
              style={{ transform: 'skewX(-2deg)' }}
              aria-hidden="true"
            />
          </span>
        </h1>

        <p className="text-lg text-slate-500 max-w-xl mx-auto leading-relaxed mb-10 font-light">
          Connect surplus equipment, supplies, and materials directly to the schools, clinics, non-profits, and
          individuals who need them most. Free. Verified. Global.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onBrowse}
            className="group flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-7 py-3.5 rounded-full transition-all shadow-xl shadow-blue-200 hover:-translate-y-0.5 text-[15px]"
          >
            Browse Items
            <span className="group-hover:translate-x-1 transition-transform">
              <IconArrow />
            </span>
          </button>
          <button
            type="button"
            onClick={onDonate}
            className="flex items-center gap-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-semibold px-7 py-3.5 rounded-full transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 text-[15px]"
          >
            <IconPlus /> List Surplus
          </button>
        </div>

        <div className="mt-16 grid grid-cols-3 gap-6 max-w-lg mx-auto border-t border-slate-100 pt-10">
          {[
            { value: '100%', label: 'Free to Use' },
            { value: '6-Digit', label: 'Server PIN Escrow' },
            { value: '50+', label: 'Countries Supported' },
          ].map(({ value, label }) => (
            <div key={label} className="text-center">
              <div className="text-2xl font-bold text-slate-900 tracking-tight">{value}</div>
              <div className="text-[12px] text-slate-500 mt-0.5 font-medium">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
