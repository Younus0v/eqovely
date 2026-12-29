import { IconGlobe, IconShield } from '../../components/Icons';

export default function MissionSection() {
  const pillars = [
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-7 h-7 text-blue-600" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      ),
      bg: 'bg-blue-50',
      title: 'Direct Resource Matching',
      desc: 'Pair donors who have usable surplus equipment and supplies directly with schools, clinics, non-profits, and individuals by category and region.',
    },
    {
      icon: <IconShield className="w-7 h-7 text-green-600" />,
      bg: 'bg-green-50',
      title: 'Server-Verified Security',
      desc: 'Database Row Level Security protects personal contact details, while our server-side 6-digit PIN handshake verifies every physical transfer.',
    },
    {
      icon: <IconGlobe className="w-7 h-7 text-violet-600" />,
      bg: 'bg-violet-50',
      title: 'Built for Global Access',
      desc: 'Designed with accessibility, low-bandwidth resilience, and zero platform fees so any community anywhere can participate.',
    },
  ];

  return (
    <section id="mission" className="py-24 bg-white scroll-mt-16">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
            <span className="text-[12px] font-semibold text-blue-600 uppercase tracking-widest">
              Our Mission
            </span>
          </div>
          <h2 className="text-4xl font-bold text-slate-900 tracking-tight mb-4">
            Bridging the Resource Gap, <br className="hidden sm:block" />
            One Transfer at a Time
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto text-[15px] leading-relaxed">
            Geographic and economic circumstance should never determine whether a student, clinic, or community
            has access to basic equipment and supplies.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {pillars.map(({ icon, bg, title, desc }) => (
            <div key={title} className="bg-slate-50 border border-slate-100 rounded-2xl p-7">
              <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center mb-4`}>
                {icon}
              </div>
              <h3 className="text-[17px] font-bold text-slate-900 mb-2">{title}</h3>
              <p className="text-[13px] text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-3xl p-8 md:p-10 text-white text-center">
          <h3 className="text-2xl font-bold mb-3">Why Eqovely Exists</h3>
          <p className="text-blue-100 text-[15px] leading-relaxed max-w-3xl mx-auto italic mb-5">
            &ldquo;A school with broken equipment often sits two miles from a company throwing out the exact same
            equipment. A clinic runs short while a warehouse has surplus sitting on a shelf. Eqovely is a structured,
            accountable bridge between surplus and need.&rdquo;
          </p>
          <div className="inline-flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-lg font-bold">
              Y
            </div>
            <div className="text-left">
              <p className="font-semibold text-white text-[14px]">Younus Hassen Abdulkadir</p>
              <p className="text-blue-200 text-[12px]">Founder, Eqovely</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
