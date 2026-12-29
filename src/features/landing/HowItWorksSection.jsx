import { IconArrow } from '../../components/Icons';

export default function HowItWorksSection({ onBrowse, onDonate, onAuth, user }) {
  const steps = [
    {
      step: 'Step 1',
      title: 'Publish usable surplus',
      desc: 'Donors — offices, labs, schools, or individuals — post photos, quantity, item condition, and pickup preferences in under two minutes. Personal email and phone stay hidden from the public.',
      cta: 'List an item',
      action: onDonate,
    },
    {
      step: 'Step 2',
      title: 'Claim and coordinate',
      desc: 'Verified schools, nonprofits, and community recipients browse by category, region, or pickup option. Claiming reserves the item and opens private real-time chat with the donor.',
      cta: 'Browse items',
      action: onBrowse,
    },
    {
      step: 'Step 3',
      title: 'Confirm in person with PIN',
      desc: 'The recipient holds a private server-issued 6-digit code. Once they inspect and accept the items in person, the donor enters the code to verify the transfer on the ledger.',
      cta: user ? 'Open dashboard' : 'Create free account',
      action: user ? onBrowse : onAuth,
    },
  ];

  return (
    <section id="how-it-works" className="py-20 bg-[#F8F9FA] border-b border-[#DDE2E7] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-[30px] sm:text-[36px] font-bold text-[#141619] tracking-[-0.025em] mb-2.5">
            How every handoff works
          </h2>
          <p className="text-[15px] text-[#596470] leading-relaxed">
            No warehouses, no middlemen, and no platform fees — just direct coordination backed by two-key
            verification at pickup.
          </p>
        </div>

        <div className="bg-white border border-[#DDE2E7] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DDE2E7]">
          {steps.map((item) => (
            <div key={item.step} className="p-7 flex flex-col">
              <span className="font-mono text-[11.5px] font-semibold text-[#DC2626] mb-3">
                {item.step}
              </span>
              <h3 className="font-display text-[19px] font-bold text-[#141619] mb-2.5">
                {item.title}
              </h3>
              <p className="text-[13.5px] text-[#596470] leading-[1.6] mb-6">
                {item.desc}
              </p>
              <button
                type="button"
                onClick={item.action}
                className="mt-auto inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#141619] hover:text-[#DC2626] transition-colors self-start"
              >
                {item.cta} <IconArrow className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
