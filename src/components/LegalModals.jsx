import Modal from './Modal';
import BrandLogo from './BrandLogo';
import { IconCheck, IconEmail, IconShield, IconX } from './Icons';
import { CATEGORIES, PROHIBITED_ITEMS } from '../lib/constants';

export function PrivacyPolicyModal({ onClose }) {
  const year = new Date().getFullYear();
  return (
    <Modal open onClose={onClose} labelledBy="pp-title" className="w-full max-w-xl">
      <div className="bg-white rounded-2xl border border-[#DCE3DF] shadow-2xl max-h-[84dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F6F7F4] border-b border-[#DCE3DF] shrink-0">
          <div>
            <h1 id="pp-title" className="font-display text-[17px] font-bold text-[#10201B]">
              Privacy Policy
            </h1>
            <p className="text-[11.5px] text-[#465B54]">Updated {year} · Eqovely Nonprofit Platform</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Privacy Policy"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#465B54] hover:bg-[#EBF3F0] hover:text-[#10201B]"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-[#2E423B] leading-relaxed space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#EBF3F0] border border-[#CBE0D7] rounded-xl p-3.5">
              <p className="text-[12px] font-bold text-[#0B4F3F] mb-1">Zero ad tracking</p>
              <p className="text-[12px] text-[#2E423B]">
                No advertising cookies, no data brokers, and cookieless aggregate performance analytics only.
              </p>
            </div>
            <div className="bg-[#F6F7F4] border border-[#DCE3DF] rounded-xl p-3.5">
              <p className="text-[12px] font-bold text-[#10201B] mb-1">Row-level privacy</p>
              <p className="text-[12px] text-[#465B54]">
                Phone, email, and tax IDs live in isolated tables. Only your active claimer sees handoff details.
              </p>
            </div>
          </div>

          <section className="space-y-1">
            <h2 className="text-[13.5px] font-bold text-[#10201B]">1. What we store</h2>
            <p>
              Account info (email, username, role, organization, region, phone, and optional institutional website/tax
              ID), plus listings, photos, likes, bookmarks, claims, and handoff messages you create.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13.5px] font-bold text-[#10201B]">2. Server-side PIN escrow</h2>
            <p>
              Every 6-digit handoff PIN is generated and checked strictly on our server with automatic 5-attempt lockout
              and 7-day reservation expiry.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13.5px] font-bold text-[#10201B]">3. Export or delete anytime</h2>
            <p>
              Download a full JSON archive of your data or permanently erase your account, uploads, messages, likes, and
              bookmarks anytime inside <strong>Settings</strong>. Questions? Email{' '}
              <a href="mailto:eqovely@gmail.com" className="text-[#0B4F3F] font-semibold underline">
                eqovely@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="px-6 py-3.5 bg-[#F6F7F4] border-t border-[#DCE3DF] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#0B4F3F] hover:bg-[#083A2E] text-white font-semibold px-5 py-2 rounded-lg transition-colors text-[13.5px]"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function TermsModal({ onClose }) {
  const year = new Date().getFullYear();
  return (
    <Modal open onClose={onClose} labelledBy="tos-title" className="w-full max-w-xl">
      <div className="bg-white rounded-2xl border border-[#DCE3DF] shadow-2xl max-h-[84dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F6F7F4] border-b border-[#DCE3DF] shrink-0">
          <div>
            <h1 id="tos-title" className="font-display text-[17px] font-bold text-[#10201B]">
              Terms of Service &amp; Waiver
            </h1>
            <p className="text-[11.5px] text-[#465B54]">Updated {year} · Please read before listing or claiming</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Terms of Service"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#465B54] hover:bg-[#EBF3F0] hover:text-[#10201B]"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-[#2E423B] leading-relaxed space-y-3.5">
          <section className="space-y-1">
            <h2 className="text-[13.5px] font-bold text-[#10201B]">1. Neutral coordination directory</h2>
            <p>
              Eqovely is a free nonprofit directory connecting donors directly with recipients. Eqovely does not take
              custody of, inspect, certify, store, or ship any listed item and is not a party to user transfers.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13.5px] font-bold text-[#10201B]">2. Strictly prohibited items</h2>
            <p>High-risk or regulated goods are prohibited and removed immediately:</p>
            <ul className="list-disc pl-5 space-y-1 text-[12.5px] text-[#465B54]">
              {PROHIBITED_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13.5px] font-bold text-[#10201B]">3. &ldquo;As-Is&rdquo; handoff &amp; device hygiene</h2>
            <p>
              All items are shared strictly <strong>AS IS</strong> without warranties. Donors must wipe personal data
              from electronics prior to handoff; recipients must inspect items in person before sharing their 6-digit
              pickup PIN.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13.5px] font-bold text-[#10201B]">4. Release of liability &amp; fair use</h2>
            <p>
              To the fullest extent permitted by law, Eqovely and its founder and volunteers are not liable for damages
              arising from listed goods or in-person meetups. Users must be 13+ and may never resell donated goods for
              commercial profit.
            </p>
          </section>
        </div>

        <div className="px-6 py-3.5 bg-[#F6F7F4] border-t border-[#DCE3DF] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#0B4F3F] hover:bg-[#083A2E] text-white font-semibold px-5 py-2 rounded-lg transition-colors text-[13.5px]"
          >
            I Understand
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ProhibitedItemsModal({ onClose }) {
  return (
    <Modal open onClose={onClose} labelledBy="prohibited-title" className="w-full max-w-xl">
      <div className="bg-white rounded-2xl border border-[#DCE3DF] shadow-2xl max-h-[84dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B4F3F] text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <IconShield className="w-4 h-4 text-[#A7F3D0]" />
            <h1 id="prohibited-title" className="font-display text-[16.5px] font-bold">
              Safety &amp; Allowed Items Guide
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Safety Policy"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-[#2E423B] leading-relaxed space-y-4">
          <div>
            <p className="text-[12px] font-bold text-[#0B4F3F] mb-2">Allowed durable categories</p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1 text-[12px] font-medium bg-[#EBF3F0] text-[#0B4F3F] px-2.5 py-1 rounded-md"
                >
                  <IconCheck className="w-3 h-3" /> {cat}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-4">
            <h2 className="text-[12.5px] font-bold text-rose-900 mb-2">Never permitted on Eqovely</h2>
            <ul className="space-y-1.5 text-[12.5px] text-rose-950/85 list-disc pl-4">
              {PROHIBITED_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <p className="text-[12px] text-[#465B54]">
            See a listing that breaks these rules? Click the report flag icon on the card or email{' '}
            <a href="mailto:eqovely@gmail.com" className="text-[#0B4F3F] font-semibold underline">
              eqovely@gmail.com
            </a>
            .
          </p>
        </div>

        <div className="px-6 py-3.5 bg-[#F6F7F4] border-t border-[#DCE3DF] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#0B4F3F] hover:bg-[#083A2E] text-white font-semibold px-5 py-2 rounded-lg text-[13.5px]"
          >
            Got it
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ContactModal({ onClose }) {
  const options = [
    {
      title: 'Feedback & Suggestions',
      desc: 'Tell us what to improve, request a feature, or report a glitch',
      href: 'mailto:eqovely@gmail.com?subject=Eqovely%20Feedback',
      badge: 'Feedback',
      badgeCls: 'bg-amber-50 text-amber-900 border-amber-200',
    },
    {
      title: 'School or Nonprofit Verification',
      desc: 'Institutional onboarding, bulk surplus donations, or partnerships',
      href: 'mailto:eqovely@gmail.com?subject=Institutional%20Partnership',
      badge: 'Partners',
      badgeCls: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    },
    {
      title: 'Safety & Security Report',
      desc: 'Prohibited items, abuse reports, or vulnerability disclosures',
      href: 'mailto:eqovely@gmail.com?subject=Safety%20or%20Security%20Report',
      badge: 'Safety',
      badgeCls: 'bg-rose-50 text-rose-900 border-rose-200',
    },
  ];

  return (
    <Modal open onClose={onClose} labelledBy="contact-title" className="w-full max-w-lg">
      <div className="bg-white rounded-2xl border border-[#DCE3DF] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F6F7F4] border-b border-[#DCE3DF]">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={26} />
            <span className="font-display font-bold text-[#10201B] text-[15px]">Contact &amp; Feedback</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#465B54] hover:bg-[#EBF3F0]"
          >
            <IconX />
          </button>
        </div>

        <div className="p-6">
          <h1 id="contact-title" className="font-display text-[21px] font-bold text-[#10201B] mb-1">
            We&apos;d love to hear from you
          </h1>
          <p className="text-[#465B54] text-[13.5px] mb-5">
            Email us anytime at{' '}
            <a href="mailto:eqovely@gmail.com" className="font-semibold text-[#0B4F3F] underline">
              eqovely@gmail.com
            </a>{' '}
            for feedback, questions, or partnerships.
          </p>

          <div className="space-y-2.5 mb-5">
            {options.map((opt) => (
              <a
                key={opt.title}
                href={opt.href}
                className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl bg-[#F6F7F4] hover:bg-[#EBF3F0] border border-[#DCE3DF] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-[13.5px] font-semibold text-[#10201B]">{opt.title}</p>
                    <span className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border ${opt.badgeCls}`}>
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#465B54] mt-0.5">{opt.desc}</p>
                </div>
                <IconEmail className="w-4 h-4 text-[#0B4F3F] shrink-0" />
              </a>
            ))}
          </div>

          <p className="text-[12px] text-[#465B54]">
            Founded by <span className="font-semibold text-[#10201B]">Younus Hassen Abdulkadir</span>
          </p>
        </div>
      </div>
    </Modal>
  );
}
