// Unified domain constants for Eqovely
// Strictly limited to safe, non-regulated, low-liability physical goods.

export const CATEGORIES = [
  'Technology',
  'Furniture',
  'Office Supplies',
  'Educational Materials',
  'Books & Media',
  'Clothing & Textiles',
  'Tools & Hardware',
  'Other',
];

export const ITEM_CONDITIONS = [
  'New / Sealed',
  'Like New',
  'Good',
  'Fair / Functional',
];

export const PICKUP_METHODS = [
  'Local Pickup',
  'Local Delivery',
  'Shipping Available',
];

export const PROHIBITED_ITEMS = [
  'Medical supplies, diagnostic devices, PPE, or health equipment',
  'Prescription drugs, over-the-counter medicines, or supplements',
  'Food, beverages, infant formula, or perishable consumables',
  'Live animals, pet food, or veterinary products',
  'Infant car seats, cribs, helmets, or regulated child safety gear',
  'Weapons, ammunition, hazardous chemicals, batteries showing damage, or flammables',
  'Recalled, broken/unsafe, counterfeit, or unlawfully obtained goods',
];

export const REGIONS = [
  'All Regions',
  'North America',
  'South America',
  'Europe',
  'Middle East',
  'Africa',
  'Asia Pacific',
  'South Asia',
  'Other',
];

export const ACCOUNT_TYPES = [
  'Individual Donor',
  'Corporate/Lab Donor',
  'School/Non-Profit Recipient',
  'Individual Recipient',
];

export const DONOR_ACCOUNT_TYPES = ['Individual Donor', 'Corporate/Lab Donor'];
export const RECIPIENT_ACCOUNT_TYPES = ['School/Non-Profit Recipient', 'Individual Recipient'];
export const ORG_ACCOUNT_TYPES = ['Corporate/Lab Donor', 'School/Non-Profit Recipient'];

export const CATEGORY_COLORS = {
  Technology: 'bg-sky-50 text-sky-900 border-sky-200',
  Furniture: 'bg-amber-50 text-amber-900 border-amber-200',
  'Office Supplies': 'bg-teal-50 text-teal-900 border-teal-200',
  'Educational Materials': 'bg-emerald-50 text-emerald-900 border-emerald-200',
  'Books & Media': 'bg-indigo-50 text-indigo-900 border-indigo-200',
  'Clothing & Textiles': 'bg-rose-50 text-rose-900 border-rose-200',
  'Tools & Hardware': 'bg-orange-50 text-orange-900 border-orange-200',
  Other: 'bg-stone-100 text-stone-800 border-stone-200',
};

export const OWNER_TYPE_BADGE = {
  'Corporate/Lab Donor': { label: 'Org Donor', cls: 'bg-[#0B4F3F] text-white' },
  'Individual Donor': { label: 'Individual Donor', cls: 'bg-[#EBF3F0] text-[#0B4F3F]' },
  'School/Non-Profit Recipient': { label: 'Verified Org', cls: 'bg-amber-100 text-amber-900' },
};

export const EWASTE_WEIGHTS = {
  Technology: 8,
  Furniture: 15,
  'Office Supplies': 2,
  'Educational Materials': 3,
  'Books & Media': 4,
  'Clothing & Textiles': 3,
  'Tools & Hardware': 6,
  Other: 3,
};

export const STATUS_BADGE = {
  available: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border border-amber-200',
  claimed: 'bg-amber-50 text-amber-800 border border-amber-200',
  transferred: 'bg-zinc-100 text-zinc-700 border border-zinc-200',
  removed: 'bg-red-50 text-red-700 border border-red-200',
};

export const STATUS_LABEL = {
  available: 'Available',
  pending: 'Pending Handoff',
  claimed: 'Claimed',
  transferred: 'Transferred',
  removed: 'Removed',
};

export const MAX_PHOTOS = 6;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB (matches Supabase Storage bucket limit)
export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const INSTITUTIONAL_DOMAINS = /\.(edu|org|gov|ac\.[a-z]{2}|k12\.[a-z]{2}\.us|sch\.uk)$/i;

export const COUNTRY_CODES = [
  { code: '+213', country: 'Algeria', flag: '🇩🇿' },
  { code: '+54', country: 'Argentina', flag: '🇦🇷' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+43', country: 'Austria', flag: '🇦🇹' },
  { code: '+973', country: 'Bahrain', flag: '🇧🇭' },
  { code: '+880', country: 'Bangladesh', flag: '🇧🇩' },
  { code: '+32', country: 'Belgium', flag: '🇧🇪' },
  { code: '+55', country: 'Brazil', flag: '🇧🇷' },
  { code: '+1', country: 'Canada', flag: '🇨🇦' },
  { code: '+56', country: 'Chile', flag: '🇨🇱' },
  { code: '+86', country: 'China', flag: '🇨🇳' },
  { code: '+57', country: 'Colombia', flag: '🇨🇴' },
  { code: '+45', country: 'Denmark', flag: '🇩🇰' },
  { code: '+20', country: 'Egypt', flag: '🇪🇬' },
  { code: '+251', country: 'Ethiopia', flag: '🇪🇹' },
  { code: '+358', country: 'Finland', flag: '🇫🇮' },
  { code: '+33', country: 'France', flag: '🇫🇷' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
  { code: '+233', country: 'Ghana', flag: '🇬🇭' },
  { code: '+30', country: 'Greece', flag: '🇬🇷' },
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+62', country: 'Indonesia', flag: '🇮🇩' },
  { code: '+353', country: 'Ireland', flag: '🇮🇪' },
  { code: '+39', country: 'Italy', flag: '🇮🇹' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+962', country: 'Jordan', flag: '🇯🇴' },
  { code: '+254', country: 'Kenya', flag: '🇰🇪' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+965', country: 'Kuwait', flag: '🇰🇼' },
  { code: '+60', country: 'Malaysia', flag: '🇲🇾' },
  { code: '+52', country: 'Mexico', flag: '🇲🇽' },
  { code: '+212', country: 'Morocco', flag: '🇲🇦' },
  { code: '+31', country: 'Netherlands', flag: '🇳🇱' },
  { code: '+64', country: 'New Zealand', flag: '🇳🇿' },
  { code: '+234', country: 'Nigeria', flag: '🇳🇬' },
  { code: '+47', country: 'Norway', flag: '🇳🇴' },
  { code: '+968', country: 'Oman', flag: '🇴🇲' },
  { code: '+92', country: 'Pakistan', flag: '🇵🇰' },
  { code: '+63', country: 'Philippines', flag: '🇵🇭' },
  { code: '+351', country: 'Portugal', flag: '🇵🇹' },
  { code: '+974', country: 'Qatar', flag: '🇶🇦' },
  { code: '+7', country: 'Russia', flag: '🇷🇺' },
  { code: '+966', country: 'Saudi Arabia', flag: '🇸🇦' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+27', country: 'South Africa', flag: '🇿🇦' },
  { code: '+34', country: 'Spain', flag: '🇪🇸' },
  { code: '+46', country: 'Sweden', flag: '🇸🇪' },
  { code: '+41', country: 'Switzerland', flag: '🇨🇭' },
  { code: '+90', country: 'Turkey', flag: '🇹🇷' },
  { code: '+971', country: 'United Arab Emirates', flag: '🇦🇪' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
  { code: '+1', country: 'United States', flag: '🇺🇸' },
];

export const COUNTRIES = COUNTRY_CODES.map((c) => ({
  id: `${c.code}-${c.country}`,
  name: c.country,
  flag: c.flag,
  code: c.code,
}));

export const TAX_ID_CONFIG = {
  '+1': { label: 'EIN / Tax ID Number', placeholder: 'e.g. 12-3456789', required: true, show: true },
  '+44': { label: 'Charity Commission Number', placeholder: 'e.g. 1234567', required: true, show: true },
  '+966': { label: 'Commercial Registration No.', placeholder: 'e.g. 1010XXXXXX', required: true, show: true },
  '+971': { label: 'Trade License / Registration No.', placeholder: 'e.g. CN-123456', required: true, show: true },
  '+49': { label: 'Vereinsregisternummer', placeholder: 'e.g. VR 12345', required: true, show: true },
  '+33': { label: 'SIRET / RNA Number', placeholder: 'e.g. W123456789', required: true, show: true },
  '+91': { label: 'NGO / Trust Registration No.', placeholder: 'e.g. DIT/E/2020/...', required: true, show: true },
  '+86': { label: 'Organization Code', placeholder: 'e.g. 12345678-9', required: true, show: true },
  '+55': { label: 'CNPJ Number', placeholder: 'e.g. 00.000.000/0001', required: true, show: true },
  '+61': { label: 'ABN / ACN Number', placeholder: 'e.g. 51 824 753 556', required: true, show: true },
  '+27': { label: 'NPO Registration Number', placeholder: 'e.g. 123-456 NPO', required: true, show: true },
  '+234': { label: 'CAC Registration Number', placeholder: 'e.g. RC 123456', required: true, show: true },
  '+254': { label: 'NGO Registration Number', placeholder: 'e.g. OP.218/051/...', required: true, show: true },
  '+20': { label: 'Ministry of Social Solidarity No.', placeholder: 'e.g. 1234/2020', required: true, show: true },
  '+92': { label: 'SECP / NGO Registration No.', placeholder: 'e.g. SECP/NGO/...', required: true, show: true },
  '+60': { label: 'ROS Registration Number', placeholder: 'e.g. PPM-001-10-...', required: true, show: true },
  '+65': { label: 'UEN / Charity Registration', placeholder: 'e.g. 201012345K', required: true, show: true },
  '+81': { label: 'Corporate Number', placeholder: 'e.g. 1234567890123', required: true, show: true },
  '+82': { label: 'Business Registration Number', placeholder: 'e.g. 123-45-67890', required: true, show: true },
  '+90': { label: 'Dernek / Vakıf Registration No.', placeholder: 'e.g. 06-123-456', required: true, show: true },
  '+251': { label: 'Registration Number', placeholder: 'If applicable', required: false, show: true },
  '+233': { label: 'Registration Number', placeholder: 'If applicable', required: false, show: true },
  '+212': { label: 'Registration Number', placeholder: 'If applicable', required: false, show: true },
  '+213': { label: 'Registration Number', placeholder: 'If applicable', required: false, show: true },
  '+880': { label: 'NGO Bureau Registration', placeholder: 'If applicable', required: false, show: true },
  '+62': { label: 'Registration Number', placeholder: 'If applicable', required: false, show: true },
  '+63': { label: 'SEC / BIR Registration', placeholder: 'If applicable', required: false, show: true },
};

export function getTaxIdConfig(dialCode) {
  return (
    TAX_ID_CONFIG[dialCode] || {
      label: 'Non-Profit Registration Number',
      placeholder: 'e.g. REG-123456',
      required: true,
      show: true,
    }
  );
}
