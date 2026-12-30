import { IconArrow } from '../../components/Icons';

export default function HowItWorksSection({ onBrowse, onDonate, onAuth, user }) {
  const steps = [
    {
      num: '01',
      badge: 'bg-emerald-100 text-[#0B4F3F]',
      title: 'Publish usable surplus',
      desc: 'Donors — offices, labs, schools, or individuals — post photos, quantity, condition, and pickup preferences in under two minutes. Personal contact info stays hidden.',
      cta: 'List an item',
      action: onDonate,
    },
    {
      num: '02',
      badge: 'bg-amber-100 text-amber-900',
      title: 'Claim and coordinate',
      desc: 'Schools, nonprofits, and community members browse by category, region, or pickup method. Claiming reserves the item for 7 days and opens real-time chat.',
      cta: 'Browse items',
      action: onBrowse,
    },
    {
      num: '03',
      badge: 'bg-teal-100 text-teal-900',
      title: 'Confirm in person with PIN',
      desc: 'The recipient holds a private server-issued 6-digit code. Once they inspect and accept the item in person, the donor enters the code to confirm the transfer.',
      cta: user ? 'Open dashboard' : 'Create free account',
      action: user ? onBrowse : onAuth,
    },
  ];

  return (
    <section id="how-it-works" className="py-20 bg-white border-b border-[#DCE3DF] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial photography column */}
          <div className="lg:col-span-5">
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#0B4F3F] mb-1.5">
              How it works
            </p>
            <h2 className="font-display text-[30px] sm:text-[36px] font-bold text-[#10201B] tracking-[-0.025em] mb-3">
              Direct handoffs, verified at pickup
            </h2>
            <p className="text-[15px] text-[#465B54] leading-relaxed mb-6">
              No warehouses, no middlemen, and zero fees — just direct coordination backed by two-key verification.
            </p>

            <figure className="rounded-2xl overflow-hidden border border-[#DCE3DF] bg-[#F6F7F4] shadow-sm">
              <img
                src="/hero-community.jpg"
                alt="Sunlit community study room equipped with natural wood desks, laptops, and library shelves"
                loading="lazy"
                decoding="async"
                className="w-full h-60 sm:h-64 object-cover"
              />
              <figcaption className="px-4 py-3 text-[12px] text-[#465B54] flex items-center justify-between gap-2 bg-[#F6F7F4]">
                <span>Working laptops, desks, and books routed directly to learners.</span>
                <span className="font-mono text-[11px] font-semibold text-[#0B4F3F] shrink-0">0% fees</span>
              </figcaption>
            </figure>
          </div>

          {/* 3-step cards */}
          <div className="lg:col-span-7 space-y-4">
            {steps.map((item) => (
              <div
                key={item.num}
                className="p-6 rounded-2xl bg-[#F6F7F4] border border-[#DCE3DF] hover:border-[#0B4F3F]/40 transition-colors flex flex-col sm:flex-row gap-4 sm:gap-5 items-start"
              >
                <span
                  className={`font-mono text-[13px] font-bold w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.badge}`}
                >
                  {item.num}
                </span>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display text-[18px] font-bold text-[#10201B] mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-[13.5px] text-[#465B54] leading-[1.6] mb-3">
                    {item.desc}
                  </p>
                  <button
                    type="button"
                    onClick={item.action}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0B4F3F] hover:text-[#083A2E] transition-colors"
                  >
                    {item.cta} <IconArrow className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
