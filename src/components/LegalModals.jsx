import Modal from './Modal';
import { IconX } from './Icons';
import { PROHIBITED_ITEMS } from '../lib/constants';

export function PrivacyPolicyModal({ onClose }) {
  const year = new Date().getFullYear();
  return (
    <Modal open onClose={onClose} labelledBy="pp-title" className="w-full max-w-2xl">
      <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDE2E7] shrink-0">
          <h1 id="pp-title" className="text-[17px] font-bold text-[#141619]">
            Privacy Policy
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Privacy Policy"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#596470] hover:bg-[#EEF1F4] hover:text-[#141619]"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-[#374151] leading-relaxed space-y-4">
          <p className="text-[12px] text-[#596470]">
            Last updated: {year} · Eqovely Nonprofit Platform
          </p>
          <p>
            Eqovely (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;the platform&rdquo;) is a free nonprofit initiative
            connecting surplus equipment, furniture, books, and supplies with schools, nonprofits, and communities.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">1. Data We Collect</h2>
          <p>
            <strong>Account data:</strong> Email address, username, account type, organization name, phone number,
            region, and (for institutional recipients) institutional website and registration/tax ID.
          </p>
          <p>
            <strong>Listing &amp; messaging data:</strong> Listing details, photos, saved bookmarks, transfer claims,
            and private messages exchanged to coordinate handoff.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">2. Access Isolation &amp; Security</h2>
          <p>
            Private contact fields (email, phone, tax ID) are stored in isolated database tables governed by
            PostgreSQL Row Level Security (RLS). Only a listing owner and their active claimer can view handoff
            contact details. Verification PINs are generated and checked exclusively on the server.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">3. Cookieless Analytics &amp; Zero Ad Tracking</h2>
          <p>
            We do not sell user data, run third-party ad trackers, or set advertising cookies. We use privacy-first,
            cookieless aggregate page analytics (Vercel Web Analytics) to monitor performance and reliability, and
            essential browser storage strictly to maintain your authenticated session.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">4. Your Rights (GDPR / CCPA)</h2>
          <p>
            You can export a complete JSON copy of your data or permanently delete your account (including your
            authentication record, listings, messages, bookmarks, notifications, and uploaded photos) at any time from{' '}
            <strong>Settings</strong>.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">5. Infrastructure &amp; Contact</h2>
          <p>
            Eqovely runs on Supabase and Vercel. Questions? Contact{' '}
            <a href="mailto:eqovely@gmail.com" className="text-[#141619] font-semibold underline">
              eqovely@gmail.com
            </a>
            . Founded by Younus Hassen Abdulkadir.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-[#DDE2E7] shrink-0">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full bg-[#141619] hover:bg-[#272B30] text-white font-semibold py-2.5 rounded-lg transition-colors text-[14px]"
          >
            Close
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
      <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDE2E7] shrink-0">
          <h1 id="tos-title" className="text-[17px] font-bold text-[#141619]">
            Terms of Service &amp; Liability Waiver
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Terms of Service"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#596470] hover:bg-[#EEF1F4] hover:text-[#141619]"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-[#374151] leading-relaxed space-y-4">
          <p className="text-[12px] text-[#596470]">Last updated: {year}</p>
          <p>
            By creating an account or using <strong>Eqovely</strong>, you agree to these Terms of Service and our
            Prohibited Items Policy.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">1. Neutral Venue — Not a Party to Transfers</h2>
          <p>
            Eqovely is a free, non-commercial coordination directory that helps donors connect directly with
            recipients. Eqovely does not take possession of, inspect, certify, store, ship, or guarantee any listed
            item and is never a party to any transfer between users.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">2. Strictly Prohibited Items</h2>
          <p>
            To protect all participants, Eqovely strictly prohibits listing, requesting, or transferring any regulated
            or high-risk goods, including:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[#374151]">
            {PROHIBITED_ITEMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            Listings violating this policy are removed without notice and may result in permanent account suspension.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">3. &ldquo;As-Is&rdquo; Condition &amp; No Warranties</h2>
          <p>
            All surplus items are offered strictly <strong>&ldquo;AS IS&rdquo;</strong> and{' '}
            <strong>&ldquo;WITH ALL FAULTS&rdquo;</strong> without express or implied warranties of merchantability,
            safety, fitness for a particular purpose, or non-infringement. Donors must wipe personal data from
            electronic devices before handoff, and recipients are solely responsible for inspecting any item prior to
            accepting or using it.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">4. Release of Liability &amp; Indemnification</h2>
          <p>
            To the fullest extent permitted by law, Eqovely and its founder, contributors, and volunteers shall not be
            liable for any direct, indirect, incidental, consequential, or personal injury damages arising out of
            listed items, user interactions, physical meetups, or transfers. You agree to release, hold harmless, and
            indemnify Eqovely against claims resulting from your listings, claims, or breach of these Terms.
          </p>

          <h2 className="text-[14px] font-bold text-[#141619]">5. Eligibility &amp; Non-Commercial Use</h2>
          <p>
            Users must be at least 13 years old (or the age of majority where required for physical handoffs).
            Commercial resale of donated items, misrepresentation of nonprofit or school status, or harassment will
            result in immediate account removal. Only share your 6-digit pickup PIN in person after inspecting and
            accepting the item.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-[#DDE2E7] shrink-0">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full bg-[#141619] hover:bg-[#272B30] text-white font-semibold py-2.5 rounded-lg transition-colors text-[14px]"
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
      <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDE2E7] shrink-0">
          <h1 id="prohibited-title" className="text-[17px] font-bold text-[#141619]">
            Safety &amp; Prohibited Items Policy
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Safety Policy"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#596470] hover:bg-[#EEF1F4] hover:text-[#141619]"
          >
            <IconX />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-[13px] text-[#374151] leading-relaxed space-y-4">
          <p>
            Eqovely focuses strictly on safe, durable physical goods — technology, furniture, office equipment,
            educational materials, books, clothing, and hand tools — so schools and communities can share resources
            with confidence.
          </p>
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4">
            <h2 className="text-[13px] font-bold text-[#991B1B] mb-2">Never permitted on Eqovely</h2>
            <ul className="space-y-1.5 text-[12.5px] text-[#7F1D1D] list-disc pl-4">
              {PROHIBITED_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <p className="text-[12.5px] text-[#596470]">
            Spot something that violates this policy? Click the flag icon on any listing so our moderation team can
            review and remove it immediately.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-[#DDE2E7] shrink-0">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full bg-[#141619] hover:bg-[#272B30] text-white font-semibold py-2.5 rounded-lg text-[14px]"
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
      title: 'General Inquiry',
      desc: 'Questions about Eqovely, accounts, or verified handoffs',
      href: 'mailto:eqovely@gmail.com',
    },
    {
      title: 'School or Nonprofit Verification',
      desc: 'Institutional onboarding, bulk surplus donations, or partnerships',
      href: 'mailto:eqovely@gmail.com?subject=Institutional%20Partnership',
    },
    {
      title: 'Safety & Security Report',
      desc: 'Prohibited items, abuse reports, or vulnerability disclosures',
      href: 'mailto:eqovely@gmail.com?subject=Safety%20or%20Security%20Report',
    },
  ];

  return (
    <Modal open onClose={onClose} labelledBy="contact-title" className="w-full max-w-2xl">
      <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDE2E7]">
          <div className="flex items-center gap-2.5">
            <img src="/eqovely.png" alt="Eqovely" className="h-6 w-auto" />
            <span className="font-display font-bold text-[#141619] text-[15px]">Contact Eqovely</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#596470] hover:bg-[#EEF1F4]"
          >
            <IconX />
          </button>
        </div>

        <div className="p-6 md:p-7">
          <h1 id="contact-title" className="text-2xl font-bold text-[#141619] mb-1.5">
            Get in touch
          </h1>
          <p className="text-[#596470] text-[14px] mb-6">
            Direct email reaches the founder directly — replies typically arrive within 24–48 hours.
          </p>

          <div className="divide-y divide-[#DDE2E7] border border-[#DDE2E7] rounded-xl overflow-hidden mb-5">
            {options.map((opt) => (
              <a
                key={opt.title}
                href={opt.href}
                className="flex items-center justify-between gap-4 px-5 py-4 bg-white hover:bg-[#F8F9FA] transition-colors"
              >
                <div>
                  <p className="text-[14px] font-semibold text-[#141619]">{opt.title}</p>
                  <p className="text-[12.5px] text-[#596470] mt-0.5">{opt.desc}</p>
                </div>
                <span className="text-[13px] font-semibold text-[#DC2626] shrink-0">Email</span>
              </a>
            ))}
          </div>

          <p className="text-[13px] text-[#596470]">
            Direct:{' '}
            <a href="mailto:eqovely@gmail.com" className="font-semibold text-[#141619] underline">
              eqovely@gmail.com
            </a>{' '}
            — Founded by Younus Hassen Abdulkadir
          </p>
        </div>
      </div>
    </Modal>
  );
}
