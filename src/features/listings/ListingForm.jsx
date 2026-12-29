import { useState } from 'react';
import PhotoUploader from './PhotoUploader';
import { IconCheck, IconLoader, IconShield } from '../../components/Icons';
import {
  CATEGORIES,
  COUNTRIES,
  MAX_PHOTOS,
  ORG_ACCOUNT_TYPES,
  RECIPIENT_ACCOUNT_TYPES,
  REGIONS,
} from '../../lib/constants';
import { createListing } from '../../lib/api';
import { cleanText } from '../../lib/security';
import { useToast } from '../../contexts/ToastContext';

const EMPTY_FORM = {
  title: '',
  organization: '',
  category: '',
  description: '',
  quantity: '',
  city_zip: '',
  region_country: '',
  country: '',
  images: [],
};

export default function ListingForm({ user, onSuccess }) {
  // All hooks declared unconditionally before any conditional return (Rules of Hooks!)
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    organization: user?.org_name || '',
    region_country: user?.region && REGIONS.includes(user.region) ? user.region : '',
  }));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [medCheck1, setMedCheck1] = useState(false);
  const [medCheck2, setMedCheck2] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);
  const showToast = useToast();

  const isRecipient = RECIPIENT_ACCOUNT_TYPES.includes(user?.account_type || '');
  const orgRequired = ORG_ACCOUNT_TYPES.includes(user?.account_type || '');

  if (isRecipient) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-[13px] text-amber-800">
        Recipient accounts can browse and claim surplus listings, but only Donor accounts can publish new items.
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('You must be signed in to publish a listing.');
      return;
    }
    if (!form.title.trim()) {
      setError('Please enter an item title.');
      return;
    }
    if (!form.category) {
      setError('Please select a category.');
      return;
    }
    if (orgRequired && !form.organization.trim()) {
      setError('Please enter your organization name.');
      return;
    }
    if (!form.country) {
      setError('Please select a country.');
      return;
    }
    if (form.quantity && (Number.isNaN(Number(form.quantity)) || Number(form.quantity) < 1)) {
      setError('Quantity must be at least 1.');
      return;
    }
    if (form.category === 'Medical Supplies' && (!medCheck1 || !medCheck2)) {
      setError('For Medical Supplies, please confirm both medical safety checkboxes.');
      return;
    }
    if (!agreed) {
      setError('Please confirm the Security & Compliance Agreement.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        title: cleanText(form.title, 100),
        organization: cleanText(form.organization || user.org_name, 120) || null,
        category: form.category,
        description: cleanText(form.description, 300) || null,
        quantity: form.quantity ? parseInt(form.quantity, 10) : null,
        location: cleanText(form.city_zip, 120) || null,
        city_zip: cleanText(form.city_zip, 120) || null,
        country: form.country,
        region_country: form.region_country || user.region || null,
        images: form.images,
        image_url: form.images.length > 0 ? JSON.stringify(form.images) : null,
        owner_id: user.id,
        owner_username: user.username || null,
        owner_org_name: user.org_name || null,
        owner_type: user.account_type || null,
        owner_region: user.region || null,
        owner_transfers_completed: user.transfers_completed || 0,
        safety_agreement: true,
        status: 'available',
        flags: 0,
        moderation_status: 'approved',
      };

      await createListing(payload, {
        contact_email: user.email || null,
        contact_phone: user.phone || null,
      });

      setForm({ ...EMPTY_FORM, organization: user.org_name || '' });
      setAgreed(false);
      setMedCheck1(false);
      setMedCheck2(false);
      setUploaderKey((k) => k + 1);
      showToast('Listing published and live!', 'success');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Failed to publish listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const inp =
    'w-full bg-white border border-slate-300 rounded-xl px-4 py-3 text-[16px] sm:text-[14px] text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all';
  const lbl = 'block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase tracking-wide';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
      <div className="lg:col-span-3">
        <div className="bg-white border border-slate-100 rounded-3xl shadow-sm p-6 sm:p-8">
          <p className="text-[13px] text-slate-500 mb-6">
            Listing as <span className="font-semibold text-slate-800">{user?.username || user?.org_name}</span> ·{' '}
            {user?.account_type}
          </p>

          {error && (
            <div role="alert" className="mb-6 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="listing-title" className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                  Item Title *
                </label>
                <span className="text-[11px] text-slate-400">{form.title.length}/100</span>
              </div>
              <input
                id="listing-title"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Dell Latitude 5420 Laptops (Lot of 10)"
                maxLength={100}
                required
                className={inp}
              />
            </div>

            {orgRequired && (
              <div>
                <label htmlFor="listing-org" className={lbl}>
                  Organization Name *
                </label>
                <input
                  id="listing-org"
                  name="organization"
                  value={form.organization}
                  onChange={handleChange}
                  placeholder="e.g. Acme Labs"
                  required
                  className={inp}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="listing-category" className={lbl}>
                  Category *
                </label>
                <select
                  id="listing-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className={inp}
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="listing-quantity" className={lbl}>
                  Quantity
                </label>
                <input
                  id="listing-quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  value={form.quantity}
                  onChange={handleChange}
                  placeholder="e.g. 25"
                  className={inp}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="listing-country" className={lbl}>
                  Country *
                </label>
                <select
                  id="listing-country"
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  required
                  className={inp}
                >
                  <option value="">Select country</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="listing-region" className={lbl}>
                  Region
                </label>
                <select
                  id="listing-region"
                  name="region_country"
                  value={form.region_country}
                  onChange={handleChange}
                  className={inp}
                >
                  <option value="">Select region</option>
                  {REGIONS.filter((r) => r !== 'All Regions').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="listing-city" className={lbl}>
                City / Area
              </label>
              <input
                id="listing-city"
                name="city_zip"
                value={form.city_zip}
                onChange={handleChange}
                placeholder="e.g. Nairobi, Jeddah, or Boston"
                className={inp}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="listing-desc" className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                  Description
                </label>
                <span className="text-[11px] text-slate-400">
                  {300 - form.description.length} chars left
                </span>
              </div>
              <textarea
                id="listing-desc"
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                maxLength={300}
                placeholder="Condition, specs, pickup instructions…"
                className={`${inp} resize-y`}
              />
            </div>

            <div>
              <span className={lbl}>
                Item Photos <span className="text-slate-400 normal-case font-normal">(up to {MAX_PHOTOS})</span>
              </span>
              <PhotoUploader
                key={uploaderKey}
                userId={user?.id}
                onChange={(images) => setForm((prev) => ({ ...prev, images }))}
              />
            </div>

            {form.category === 'Medical Supplies' && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 space-y-3">
                <p className="text-[12px] font-semibold text-teal-800">
                  Medical Supplies — Required Safety Confirmation
                </p>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={medCheck1}
                    onChange={(e) => setMedCheck1(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-teal-600 shrink-0"
                  />
                  <span className="text-[12px] text-teal-800 leading-relaxed">
                    I confirm these items are <strong>unused, unexpired, and safe for transfer</strong>.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={medCheck2}
                    onChange={(e) => setMedCheck2(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-teal-600 shrink-0"
                  />
                  <span className="text-[12px] text-teal-800 leading-relaxed">
                    I confirm I am <strong>not listing prescription drugs, controlled substances, or sterile surgical gear</strong>.
                  </span>
                </label>
              </div>
            )}

            <div className={`rounded-xl border p-4 transition-all ${agreed ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'}`}>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-blue-600 shrink-0"
                />
                <div>
                  <p className="text-[13px] font-semibold text-slate-800">
                    Security &amp; Compliance Agreement
                  </p>
                  <p className="text-[12px] text-slate-500 mt-0.5 leading-relaxed">
                    I confirm this item is <strong>legal, functional, and safe</strong> for transfer, with no hazardous or prohibited goods.
                  </p>
                </div>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3.5 rounded-xl transition-all text-[15px]"
            >
              {submitting ? (
                <>
                  <IconLoader /> Publishing…
                </>
              ) : (
                <>
                  <IconCheck /> Publish Listing
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <aside className="lg:col-span-2 space-y-4">
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
          <h2 className="text-[14px] font-bold text-slate-900 mb-3">Tips for a great listing</h2>
          <ul className="space-y-2.5 text-[13px] text-slate-600 leading-relaxed">
            <li>1. Clear photos in good light help items get claimed faster.</li>
            <li>2. Include model names, dimensions, and exact quantities.</li>
            <li>3. Share realistic pickup availability so recipients can plan transport.</li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
          <div className="flex items-center gap-2 mb-2">
            <IconShield className="w-5 h-5" />
            <h2 className="text-[14px] font-bold">Server-Verified Handoffs</h2>
          </div>
          <p className="text-[12px] text-blue-100 leading-relaxed">
            Your email and phone stay hidden from the public and are only unlocked for your active claimer. Every
            transfer is finalized by entering the recipient&apos;s private 6-digit PIN in person.
          </p>
        </div>
      </aside>
    </div>
  );
}
