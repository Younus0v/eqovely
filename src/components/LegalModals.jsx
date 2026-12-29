import Modal from './Modal';
import { IconX } from './Icons';

export function PrivacyPolicyModal({ onClose }) {
  const year = new Date().getFullYear();
  return (
    <Modal open onClose={onClose} labelledBy="pp-title" className="w-full max-w-2xl">
      <div className="bg-white rounded-3xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h1 id="pp-title" className="text-[17px] font-bold text-slate-900">
            Privacy Policy
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Privacy Policy"
            className="w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-slate-600 leading-relaxed space-y-4">
          <p className="text-[11px] text-slate-400">
            Last updated: {year} · Eqovely Nonprofit Platform
          </p>
          <p>
            Eqovely (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;the platform&rdquo;) is a nonprofit initiative
            connecting surplus resources with schools, clinics, non-profits, and individuals who need them.
          </p>

          <h2 className="text-[14px] font-bold text-slate-800">1. Data We Collect</h2>
          <p>
            <strong>Account data:</strong> Email address, username, account type, organization name, phone number,
            region, and (for institutional recipients) institutional website and registration/tax ID.
          </p>
          <p>
            <strong>Listing &amp; messaging data:</strong> Listing details, photos, transfer claims, and private
            messages exchanged to coordinate pickup.
          </p>

          <h2 className="text-[14px] font-bold text-slate-800">2. Access Isolation &amp; Security</h2>
          <p>
            Private contact fields (email, phone, tax ID) are stored in isolated database tables governed by
            PostgreSQL Row Level Security (RLS). Only a listing owner and their active claimer can access contact
            details for a handoff. Verification PINs are generated and checked exclusively on the server; donors
            never receive a claimer&apos;s PIN before pickup.
          </p>

          <h2 className="text-[14px] font-bold text-slate-800">3. No Tracking or Data Sales</h2>
          <p>
            We do not sell user data, run third-party advertising trackers, or share data with data brokers.
            Essential browser storage is used strictly to maintain your authenticated session.
          </p>

          <h2 className="text-[14px] font-bold text-slate-800">4. Your Rights (GDPR / CCPA)</h2>
          <p>
            You can export a complete JSON copy of your data or permanently delete your account (including your
            authentication record, listings, messages, notifications, and uploaded photos) at any time from{' '}
            <strong>Settings</strong>.
          </p>

          <h2 className="text-[14px] font-bold text-slate-800">5. Infrastructure &amp; Contact</h2>
          <p>
            Eqovely runs on Supabase (PostgreSQL, Auth, Realtime, Storage). Questions? Contact{' '}
            <a href="mailto:eqovely@gmail.com" className="text-blue-600 underline">
              eqovely@gmail.com
            </a>
            . Founded by Younus Hassen Abdulkadir.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all"
          >
            I Understand
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function TermsModal({ onClose }) {
  const year = new Date().getFullYear();
  return (
    <Modal open onClose={onClose} labelledBy="tos-title" className="w-full max-w-2xl">
      <div className="bg-white rounded-3xl shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h1 id="tos-title" className="text-[17px] font-bold text-slate-900">
            Terms of Service
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Terms of Service"
            className="w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-slate-600 leading-relaxed space-y-4">
          <p className="text-[11px] text-slate-400">Last updated: {year}</p>
          <p>
            Welcome to <strong>Eqovely</strong>. By creating an account or using the platform, you agree to these Terms.
          </p>
          <h2 className="text-[14px] font-bold text-slate-800">1. Platform Role</h2>
          <p>
            Eqovely is a free nonprofit coordination platform connecting surplus resource donors with recipients.
            Eqovely is not a logistics carrier, warranty provider, or party to physical exchanges.
          </p>
          <h2 className="text-[14px] font-bold text-slate-800">2. Eligibility &amp; Acceptable Use</h2>
          <p>
            Users must be at least 13 years old. Misrepresenting institutional credentials, listing prohibited or
            hazardous goods, commercial resale of donated resources, or harassing other users results in removal.
          </p>
          <h2 className="text-[14px] font-bold text-slate-800">3. Medical Supplies</h2>
          <p>
            Donors must never list prescription drugs, controlled substances, or expired/unsafe medical items.
            Recipients accept medical supplies at their own professional discretion and risk.
          </p>
          <h2 className="text-[14px] font-bold text-slate-800">4. Physical Handoffs &amp; PIN Verification</h2>
          <p>
            Both sides are responsible for safe, lawful handoffs. Only share your 6-digit pickup PIN with the donor
            in person once you have inspected and accepted the items.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all"
          >
            I Understand
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ContactModal({ onClose }) {
  const options = [
    {
      title: 'General Inquiry',
      desc: 'Questions about Eqovely or how transfers work',
      href: 'mailto:eqovely@gmail.com',
      bg: 'bg-blue-50 text-blue-600 border-blue-100',
    },
    {
      title: 'Institutional Partnership',
      desc: 'Schools, clinics, nonprofits, or corporate donors',
      href: 'mailto:eqovely@gmail.com?subject=Partnership%20Inquiry',
      bg: 'bg-green-50 text-green-600 border-green-100',
    },
    {
      title: 'Report a Safety Issue',
      desc: 'Technical bugs, security disclosures, or content concerns',
      href: 'mailto:eqovely@gmail.com?subject=Safety%20or%20Issue%20Report',
      bg: 'bg-amber-50 text-amber-600 border-amber-100',
    },
  ];

  return (
    <Modal open onClose={onClose} labelledBy="contact-title" className="w-full max-w-3xl">
      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <img src="/eqovely.png" alt="Eqovely" className="h-7 w-auto" />
            <span className="font-bold text-slate-900 text-[15px]">Contact Eqovely</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
          >
            <IconX />
          </button>
        </div>

        <div className="p-6 md:p-8">
          <div className="text-center mb-6">
            <h1 id="contact-title" className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">
              Let&apos;s connect.
            </h1>
            <p className="text-slate-500 text-[14px] max-w-md mx-auto">
              Whether you&apos;re a donor, recipient institution, or partner — we typically reply within 24–48 hours.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {options.map((opt) => (
              <a
                key={opt.title}
                href={opt.href}
                className="group flex flex-col justify-between gap-3 p-5 rounded-2xl border border-slate-100 hover:border-slate-200 hover:shadow-md transition-all"
              >
                <div>
                  <span className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full border mb-3 ${opt.bg}`}>
                    Email
                  </span>
                  <p className="text-[15px] font-bold text-slate-900 mb-1">{opt.title}</p>
                  <p className="text-[12px] text-slate-500 leading-relaxed">{opt.desc}</p>
                </div>
                <span className="text-[12px] font-semibold text-blue-600 group-hover:text-blue-700">
                  Send email →
                </span>
              </a>
            ))}
          </div>

          <p className="text-center text-[13px] text-slate-500">
            Direct:{' '}
            <a href="mailto:eqovely@gmail.com" className="font-semibold text-blue-600 hover:underline">
              eqovely@gmail.com
            </a>{' '}
            · Founded by Younus Hassen Abdulkadir
          </p>
        </div>
      </div>
    </Modal>
  );
}
