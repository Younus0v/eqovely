import Modal from './Modal';
import BrandLogo from './BrandLogo';
import { IconCheck, IconEmail, IconShield, IconX } from './Icons';
import { CATEGORIES, PROHIBITED_ITEMS } from '../lib/constants';

export function PrivacyPolicyModal({ onClose }) {
  const year = new Date().getFullYear();
  return (
    <Modal open onClose={onClose} labelledBy="pp-title" className="w-full max-w-xl">
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl max-h-[84dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#F9FAFB] border-b border-[#E5E7EB] shrink-0">
          <div>
            <h1 id="pp-title" className="font-display text-[16px] font-bold text-[#111827]">
              Privacy Policy
            </h1>
            <p className="text-[11.5px] text-[#6B7280]">Updated {year} · Eqovely Free Surplus Marketplace</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Privacy Policy"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 text-[13px] text-[#374151] leading-relaxed space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-3">
              <p className="text-[12px] font-bold text-[#111827] mb-0.5">Zero ad tracking</p>
              <p className="text-[12px] text-[#6B7280]">
                No advertising cookies, no data brokers, and cookieless aggregate performance analytics only.
              </p>
            </div>
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-3">
              <p className="text-[12px] font-bold text-[#111827] mb-0.5">Row-level privacy</p>
              <p className="text-[12px] text-[#6B7280]">
                Phone numbers and tax IDs stay strictly private in isolated tables and are never shown on listings.
                Signed-in members can reach donors via in-app chat or listing email.
              </p>
            </div>
          </div>

          <section className="space-y-1">
            <h2 className="text-[13px] font-bold text-[#111827]">1. What we store</h2>
            <p>
              Account info (email, username, role, organization, region, phone, and optional institutional website/tax
              ID), plus listings, photos, bookmarks, claims, and handoff messages you create.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13px] font-bold text-[#111827]">2. Server-side PIN escrow</h2>
            <p>
              Every 6-digit handoff PIN is generated and checked strictly on our server with automatic 5-attempt lockout.
              Uncollected holds automatically release back to Available after 7 days without deleting the listing.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13px] font-bold text-[#111827]">3. Export or delete anytime</h2>
            <p>
              Download a full JSON archive of your data or permanently erase your account, uploads, messages, and
              bookmarks anytime inside <strong>Settings</strong>. Questions? Email{' '}
              <a href="mailto:eqovely@gmail.com" className="text-[#111827] font-semibold underline">
                eqovely@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="px-5 py-3 bg-[#F9FAFB] border-t border-[#E5E7EB] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#111827] hover:bg-[#1F2937] text-white font-semibold px-5 py-2 rounded-lg transition-colors text-[13px]"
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
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl max-h-[84dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#F9FAFB] border-b border-[#E5E7EB] shrink-0">
          <div>
            <h1 id="tos-title" className="font-display text-[16px] font-bold text-[#111827]">
              Terms of Service &amp; Waiver
            </h1>
            <p className="text-[11.5px] text-[#6B7280]">Updated {year} · Please read before listing or claiming</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Terms of Service"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 text-[13px] text-[#374151] leading-relaxed space-y-3.5">
          <section className="space-y-1">
            <h2 className="text-[13px] font-bold text-[#111827]">1. Neutral coordination marketplace</h2>
            <p>
              Eqovely is a free marketplace connecting donors directly with recipients. Eqovely does not take
              custody of, inspect, certify, store, or ship any listed item and is not a party to user transfers.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13px] font-bold text-[#111827]">2. Strictly prohibited items</h2>
            <p>High-risk or regulated goods are prohibited and removed immediately:</p>
            <ul className="list-disc pl-5 space-y-1 text-[12px] text-[#6B7280]">
              {PROHIBITED_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13px] font-bold text-[#111827]">3. &ldquo;As-Is&rdquo; handoff &amp; device hygiene</h2>
            <p>
              All items are shared strictly <strong>AS IS</strong> without warranties. Donors must wipe personal data
              from electronics prior to handoff; recipients must inspect items in person before sharing their 6-digit
              pickup PIN.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-[13px] font-bold text-[#111827]">4. Release of liability &amp; fair use</h2>
            <p>
              To the fullest extent permitted by law, Eqovely and its founder and volunteers are not liable for damages
              arising from listed goods or in-person meetups. Users must be 13+ and may never resell donated goods for
              commercial profit.
            </p>
          </section>
        </div>

        <div className="px-5 py-3 bg-[#F9FAFB] border-t border-[#E5E7EB] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#111827] hover:bg-[#1F2937] text-white font-semibold px-5 py-2 rounded-lg transition-colors text-[13px]"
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
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl max-h-[84dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#111827] text-white shrink-0">
          <div className="flex items-center gap-2">
            <IconShield className="w-4 h-4 text-gray-300" />
            <h1 id="prohibited-title" className="font-display text-[15.5px] font-bold">
              Safety &amp; Allowed Items Guide
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Safety Policy"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-300 hover:bg-white/10 hover:text-white"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 text-[13px] text-[#374151] leading-relaxed space-y-4">
          <div>
            <p className="text-[12px] font-bold text-[#111827] mb-2">Allowed durable categories</p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1 text-[12px] font-medium bg-[#F3F4F6] text-[#374151] px-2.5 py-1 rounded-md"
                >
                  <IconCheck className="w-3 h-3 text-[#111827]" /> {cat}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-red-50/70 border border-red-200 rounded-xl p-3.5">
            <h2 className="text-[12.5px] font-bold text-red-900 mb-1.5">Never permitted on Eqovely</h2>
            <ul className="space-y-1 text-[12px] text-red-950/85 list-disc pl-4">
              {PROHIBITED_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <p className="text-[12px] text-[#6B7280]">
            See a listing that breaks these rules? Click the report flag icon on the card or email{' '}
            <a href="mailto:eqovely@gmail.com" className="text-[#111827] font-semibold underline">
              eqovely@gmail.com
            </a>
            .
          </p>
        </div>

        <div className="px-5 py-3 bg-[#F9FAFB] border-t border-[#E5E7EB] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#111827] hover:bg-[#1F2937] text-white font-semibold px-5 py-2 rounded-lg text-[13px]"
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
      desc: 'Tell us what to improve, request a feature, or report a bug',
      href: 'mailto:eqovely@gmail.com?subject=Eqovely%20Feedback',
    },
    {
      title: 'School or Nonprofit Verification',
      desc: 'Institutional onboarding, bulk donations, or partnerships',
      href: 'mailto:eqovely@gmail.com?subject=Institutional%20Partnership',
    },
    {
      title: 'Safety & Security Report',
      desc: 'Prohibited items, abuse reports, or security disclosures',
      href: 'mailto:eqovely@gmail.com?subject=Safety%20or%20Security%20Report',
    },
  ];

  return (
    <Modal open onClose={onClose} labelledBy="contact-title" className="w-full max-w-lg">
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#F9FAFB] border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2">
            <BrandLogo size={24} />
            <span className="font-display font-bold text-[#111827] text-[15px]">Contact &amp; Feedback</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
          >
            <IconX />
          </button>
        </div>

        <div className="p-5">
          <h1 id="contact-title" className="font-display text-[19px] font-bold text-[#111827] mb-1">
            Get in touch
          </h1>
          <p className="text-[#6B7280] text-[13px] mb-4">
            Email us anytime at{' '}
            <a href="mailto:eqovely@gmail.com" className="font-semibold text-[#111827] underline">
              eqovely@gmail.com
            </a>{' '}
            for feedback, questions, or partnerships.
          </p>

          <div className="space-y-2 mb-4">
            {options.map((opt) => (
              <a
                key={opt.title}
                href={opt.href}
                className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#F9FAFB] hover:bg-[#F3F4F6] border border-[#E5E7EB] hover:border-[#9CA3AF] transition-colors"
              >
                <div>
                  <p className="text-[13px] font-semibold text-[#111827]">{opt.title}</p>
                  <p className="text-[12px] text-[#6B7280] mt-0.5">{opt.desc}</p>
                </div>
                <IconEmail className="w-4 h-4 text-[#111827] shrink-0" />
              </a>
            ))}
          </div>

          <p className="text-[12px] text-[#6B7280]">
            Founded by <span className="font-semibold text-[#111827]">Younus Hassen Abdulkadir</span>
          </p>
        </div>
      </div>
    </Modal>
  );
}
