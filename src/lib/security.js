// Security, URL allowlisting, and validation utilities.
// React automatically escapes JSX text nodes, so plain-text fields are normalized
// (trimmed/bounded) rather than HTML-encoded at input time. Strict HTML escaping
// is applied ONLY at raw HTML output boundaries (e.g., downloadable reports).

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function cleanText(str, maxLength = 500) {
  return String(str ?? '')
    .replace(/\0/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeUsername(val) {
  return String(val ?? '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 25);
}

/**
 * Validates that an image URL uses a safe protocol (https:, http:, or blob: for local preview)
 * and blocks javascript:, data:, vbscript:, etc. Resolves CodeQL js/xss-through-dom & url-scheme alerts.
 */
export function toSafeImageUrl(rawUrl, { allowBlob = false } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Relative same-origin static assets (e.g. /eqovely.png)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    if (allowBlob && parsed.protocol === 'blob:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function validatePhone(dialCode, phone) {
  const digits = String(phone || '').replace(/[\s\-().]/g, '');
  if (!/^\d+$/.test(digits)) return false;
  const total = `${dialCode || ''}${digits}`.replace('+', '').length;
  return total >= 7 && total <= 15;
}

export function getPasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: '', color: '' };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-red-500' };
  if (score <= 2) return { score, label: 'Fair', color: 'bg-amber-500' };
  if (score <= 3) return { score, label: 'Good', color: 'bg-blue-500' };
  return { score, label: 'Strong', color: 'bg-green-500' };
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidDomain(domain) {
  const clean = String(domain || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '');
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(clean);
}
