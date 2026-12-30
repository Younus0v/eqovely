import { IconArrow } from '../../components/Icons';

export default function HowItWorksSection({ onBrowse, onDonate, onAuth, user }) {
  const steps = [
    {
      num: '01',
      title: 'List usable surplus',
      desc: 'Post photos, quantity, honest condition (New, Good, Fair, or Bad), and pickup options in two minutes. Personal email and phone stay private.',
      cta: 'Post an item',
      action: onDonate,
    },
    {
      num: '02',
      title: 'Claim and message',
      desc: 'Anyone can filter by category, condition, or region and claim available items. Claiming reserves the item and opens real-time chat; uncollected holds release after 7 days without deleting the listing.',
      cta: 'Browse items',
      action: onBrowse,
    },
    {
      num: '03',
      title: 'Confirm pickup with PIN',
      desc: 'The claimer holds a private server-issued 6-digit code. Once they inspect and accept the item in person, the donor enters the code to confirm.',
      cta: user ? 'Open dashboard' : 'Create free account',
      action: user ? onBrowse : onAuth,
    },
  ];

  return (
    <section id="how-it-works" className="py-12 bg-white border-b border-[#E5E7EB] scroll-mt-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1">
              How it works
            </p>
            <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-[#111827]">
              Direct handoffs, verified at pickup
            </h2>
          </div>
          <p className="text-[13.5px] text-[#6B7280] max-w-md">
            No warehouses, no middlemen, and zero fees — just direct community coordination.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-4 rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#F7F8F9] flex flex-col">
            <img
              src="/hero-community.jpg"
              alt="Sunlit community study room equipped with natural wood desks, laptops, and library shelves"
              loading="lazy"
              decoding="async"
              className="w-full h-48 lg:h-full object-cover"
            />
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {steps.map((item) => (
              <div
                key={item.num}
                className="p-5 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] flex flex-col"
              >
                <span className="font-mono text-[12px] font-bold text-white bg-[#111827] w-8 h-8 rounded-lg flex items-center justify-center mb-3">
                  {item.num}
                </span>
                <h3 className="font-semibold text-[15px] text-[#111827] mb-1.5">
                  {item.title}
                </h3>
                <p className="text-[13px] text-[#4B5563] leading-relaxed mb-4">
                  {item.desc}
                </p>
                <button
                  type="button"
                  onClick={item.action}
                  className="mt-auto inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#111827] hover:underline self-start"
                >
                  {item.cta} <IconArrow className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
