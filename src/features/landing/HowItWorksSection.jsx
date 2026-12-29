import { IconArrow, IconBox, IconCheck, IconSearch } from '../../components/Icons';

export default function HowItWorksSection({ onBrowse, onDonate, onAuth, user }) {
  const steps = [
    {
      number: '01',
      icon: <IconBox className="w-7 h-7 text-blue-600" />,
      iconBg: 'bg-blue-100',
      title: 'List Your Surplus',
      desc: 'Donors — companies, labs, or individuals — post surplus items in minutes with photos, quantity, location, and category. Zero fees.',
      cta: 'List an Item',
      action: onDonate,
      color: 'bg-blue-50/70 border-blue-100',
      numberColor: 'text-blue-600',
    },
    {
      number: '02',
      icon: <IconSearch className="w-7 h-7 text-green-600" />,
      iconBg: 'bg-green-100',
      title: 'Browse & Claim',
      desc: 'Schools, clinics, non-profits, and individuals browse listings by category and region. Claiming generates a private server-issued 6-digit pickup PIN.',
      cta: 'Browse Items',
      action: onBrowse,
      color: 'bg-green-50/70 border-green-100',
      numberColor: 'text-green-600',
    },
    {
      number: '03',
      icon: <IconCheck className="w-7 h-7 text-amber-600" />,
      iconBg: 'bg-amber-100',
      title: 'Verify & Transfer',
      desc: 'Coordinate pickup in real-time chat. At handoff, the recipient shares their PIN and the donor enters it to finalize the verified transfer.',
      cta: user ? 'Open Dashboard' : 'Sign Up Free',
      action: user ? onBrowse : onAuth,
      color: 'bg-amber-50/70 border-amber-100',
      numberColor: 'text-amber-600',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-white border-t border-slate-100 scroll-mt-16">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-14">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
            <span className="text-[12px] font-semibold text-blue-600 uppercase tracking-widest">
              How It Works
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">
            Three steps. Real impact.
          </h2>
          <p className="text-slate-500 max-w-md mx-auto text-[15px] leading-relaxed">
            From surplus to purpose — fast, free, and verified at handoff.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, i) => (
            <div
              key={step.number}
              className={`relative border rounded-3xl p-8 flex flex-col gap-5 ${step.color}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-5xl font-black tracking-tight opacity-20 ${step.numberColor}`}>
                  {step.number}
                </span>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${step.iconBg}`}>
                  {step.icon}
                </div>
              </div>
              <div>
                <h3 className="text-[18px] font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-[13px] text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
              <button
                type="button"
                onClick={step.action}
                className="mt-auto inline-flex items-center gap-2 text-[13px] font-semibold text-slate-800 hover:text-blue-600 transition-colors group"
              >
                {step.cta}
                <span className="group-hover:translate-x-1 transition-transform">
                  <IconArrow />
                </span>
              </button>
              {i < 2 && (
                <div
                  className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-white border border-slate-200 rounded-full items-center justify-center shadow-sm"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3 h-3 text-slate-400">
                    <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-10 bg-slate-900 rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-white font-bold text-[18px] mb-1">Ready to make an impact?</p>
            <p className="text-slate-400 text-[13px]">
              Join Eqovely today — free for donors and recipients worldwide.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onDonate}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl transition-all text-[14px]"
            >
              List Surplus
            </button>
            <button
              type="button"
              onClick={onBrowse}
              className="bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3 rounded-xl transition-all text-[14px] border border-white/20"
            >
              Browse Items
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
