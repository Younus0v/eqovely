import { useState } from 'react';
import PhotoUploader from './PhotoUploader';
import { IconCheck, IconLoader, IconShield } from '../../components/Icons';
import {
  CATEGORIES,
  COUNTRIES,
  ITEM_CONDITIONS,
  MAX_PHOTOS,
  ORG_ACCOUNT_TYPES,
  PICKUP_METHODS,
  PROHIBITED_ITEMS,
  RECIPIENT_ACCOUNT_TYPES,
  REGIONS,
  inferRegionFromCountry,
} from '../../lib/constants';
import { createListing } from '../../lib/api';
import { trackEvent } from '../../lib/analytics';
import { cleanText } from '../../lib/security';
import { useToast } from '../../contexts/ToastContext';

const EMPTY_FORM = {
  title: '',
  organization: '',
  category: '',
  condition: 'Good',
  pickup_method: 'Local Pickup',
  description: '',
  quantity: '',
  city_zip: '',
  region_country: '',
  country: '',
  images: [],
};

export default function ListingForm({ user, onSuccess }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    organization: user?.org_name || '',
    region_country: user?.region && REGIONS.includes(user.region) ? user.region : '',
  }));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);
  const showToast = useToast();

  const isRecipient = RECIPIENT_ACCOUNT_TYPES.includes(user?.account_type || '');
  const orgRequired = ORG_ACCOUNT_TYPES.includes(user?.account_type || '');

  if (isRecipient) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-[13.5px] text-amber-900">
        Recipient accounts can browse, bookmark, and claim surplus listings, while Donor accounts publish new items.
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'country') {
        const inferred = inferRegionFromCountry(value);
        if (inferred) next.region_country = inferred;
      }
      return next;
    });
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('Sign in to publish a listing.');
      return;
    }
    if (!form.title.trim()) {
      setError('Enter an item title.');
      return;
    }
    if (!form.category) {
      setError('Select a category.');
      return;
    }
    if (orgRequired && !form.organization.trim()) {
      setError('Enter your organization name.');
      return;
    }
    if (!form.country) {
      setError('Select a country.');
      return;
    }
    const rawQty = String(form.quantity ?? '').trim();
    let parsedQty = null;
    if (rawQty !== '') {
      const qNum = Number(rawQty);
      if (!Number.isInteger(qNum) || qNum < 1 || qNum > 1_000_000) {
        setError('Quantity must be a whole number between 1 and 1,000,000.');
        return;
      }
      parsedQty = qNum;
    }
    if (!agreed) {
      setError('Confirm the Safety, Prohibited Items & As-Is Transfer Agreement before publishing.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        title: cleanText(form.title, 100),
        organization: cleanText(form.organization || user.org_name, 120) || null,
        category: form.category,
        condition: form.condition || 'Good',
        pickup_method: form.pickup_method || 'Local Pickup',
        description: cleanText(form.description, 300) || null,
        quantity: parsedQty,
        location: cleanText(form.city_zip, 120) || null,
        country: form.country,
        region_country:
          form.region_country ||
          inferRegionFromCountry(form.country) ||
          (REGIONS.includes(user.region) ? user.region : null),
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
      });

      trackEvent('listing_published', {
        category: form.category,
        pickup_method: form.pickup_method,
      });

      setForm({ ...EMPTY_FORM, organization: user.org_name || '' });
      setAgreed(false);
      setUploaderKey((k) => k + 1);
      showToast('Listing published and live.', 'success');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Could not publish listing. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inp =
    'w-full bg-white border border-[#D1D5DB] rounded-lg px-3 py-2 text-[14px] text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#111827] transition-colors';
  const lbl = 'block text-[12px] font-semibold text-[#111827] mb-1';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
      <div className="lg:col-span-3">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7">
          <p className="text-[13px] text-[#6B7280] mb-6">
            Publishing as <span className="font-semibold text-[#111827]">{user?.username || user?.org_name}</span> ·{' '}
            {user?.account_type}
          </p>

          {error && (
            <div role="alert" className="mb-5 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-[13px] text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="listing-title" className="text-[12px] font-semibold text-[#111827]">
                  Item title *
                </label>
                <span className="text-[11.5px] font-mono text-[#6B7280] tabular-nums">{form.title.length}/100</span>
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
                  Organization name *
                </label>
                <input
                  id="listing-org"
                  name="organization"
                  value={form.organization}
                  onChange={handleChange}
                  placeholder="e.g. Northside Labs"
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
                  placeholder="e.g. 12"
                  className={inp}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="listing-condition" className={lbl}>
                  Condition *
                </label>
                <select
                  id="listing-condition"
                  name="condition"
                  value={form.condition}
                  onChange={handleChange}
                  required
                  className={inp}
                >
                  {ITEM_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="listing-pickup" className={lbl}>
                  Pickup / delivery option *
                </label>
                <select
                  id="listing-pickup"
                  name="pickup_method"
                  value={form.pickup_method}
                  onChange={handleChange}
                  required
                  className={inp}
                >
                  {PICKUP_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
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
                      {c.name}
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
                City or area
              </label>
              <input
                id="listing-city"
                name="city_zip"
                value={form.city_zip}
                onChange={handleChange}
                placeholder="e.g. Riyadh, Nairobi, or Boston"
                className={inp}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="listing-desc" className="text-[12px] font-semibold text-[#111827]">
                  Description
                </label>
                <span className="text-[11.5px] font-mono text-[#6B7280] tabular-nums">
                  {300 - form.description.length} left
                </span>
              </div>
              <textarea
                id="listing-desc"
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                maxLength={300}
                placeholder="Model details, dimensions, pickup hours, or what is included…"
                className={`${inp} resize-y`}
              />
            </div>

            <div>
              <span className={lbl}>
                Photos <span className="text-[#6B7280] font-normal">(up to {MAX_PHOTOS})</span>
              </span>
              <PhotoUploader
                key={uploaderKey}
                userId={user?.id}
                onChange={(images) => setForm((prev) => ({ ...prev, images }))}
              />
            </div>

            <div className={`rounded-xl border p-3.5 transition-colors ${agreed ? 'bg-[#F3F4F6] border-[#111827]' : 'bg-[#F9FAFB] border-[#E5E7EB]'}`}>
              <div className="flex items-start gap-3">
                <input
                  id="listing-safety-agree"
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#111827] shrink-0 cursor-pointer"
                />
                <label htmlFor="listing-safety-agree" className="cursor-pointer">
                  <p className="text-[12.5px] font-semibold text-[#111827]">
                    Safety, Prohibited Items &amp; As-Is Agreement
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-relaxed">
                    I confirm this item is <strong>safe, lawful, non-hazardous</strong>, contains no medical
                    supplies, food, pharmaceuticals, live animals, recalled goods, or unwiped personal data, and is
                    offered strictly <strong>as-is</strong> directly to the recipient.
                  </p>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg transition-colors text-[14px]"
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
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <h2 className="font-display text-[15px] font-bold text-[#111827] mb-3">
            Tips for faster claims
          </h2>
          <ul className="space-y-2 text-[13px] text-[#6B7280] leading-relaxed list-disc pl-4">
            <li>Clear daylight photos build trust immediately.</li>
            <li>Note exact counts, model numbers, and whether chargers or cables are included.</li>
            <li>Factory-reset laptops, tablets, or phones before handoff.</li>
          </ul>
        </div>

        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-2 text-[#991B1B]">
            <IconShield className="w-4 h-4" />
            <h2 className="font-display text-[14.5px] font-bold">Prohibited items</h2>
          </div>
          <ul className="space-y-1.5 text-[12px] text-[#7F1D1D] list-disc pl-4 leading-relaxed">
            {PROHIBITED_ITEMS.slice(0, 5).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
