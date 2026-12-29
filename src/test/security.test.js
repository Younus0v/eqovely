import { describe, expect, it } from 'vitest';
import {
  cleanText,
  escapeHtml,
  getPasswordStrength,
  isValidDomain,
  isValidEmail,
  sanitizeUsername,
  toSafeImageUrl,
  validatePhone,
} from '../lib/security';
import { TAX_ID_CONFIG, getTaxIdConfig } from '../lib/constants';

describe('security utilities', () => {
  it('allows safe https, http, and relative static image URLs', () => {
    expect(toSafeImageUrl('https://cdn.example.com/photo.jpg')).toBe(
      'https://cdn.example.com/photo.jpg'
    );
    expect(toSafeImageUrl('/eqovely.png')).toBe('/eqovely.png');
  });

  it('blocks dangerous URL schemes and protocol-relative URLs', () => {
    expect(toSafeImageUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeImageUrl('JAVASCRIPT:alert(1)')).toBeNull();
    expect(toSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(toSafeImageUrl('vbscript:msgbox(1)')).toBeNull();
    expect(toSafeImageUrl('//evil.example/tracker.png')).toBeNull();
    expect(toSafeImageUrl('')).toBeNull();
    expect(toSafeImageUrl(null)).toBeNull();
  });

  it('blocks blob: URLs by default and allows them only when opted in', () => {
    const blobUrl = 'blob:https://eqovely.org/1234-5678';
    expect(toSafeImageUrl(blobUrl)).toBeNull();
    expect(toSafeImageUrl(blobUrl, { allowBlob: true })).toBe(blobUrl);
  });

  it('escapes HTML special characters strictly', () => {
    expect(escapeHtml(`<img src="x" onerror='alert(1)'> &`)).toBe(
      '&lt;img src=&quot;x&quot; onerror=&#039;alert(1)&#039;&gt; &amp;'
    );
  });

  it('normalizes plain text and strips null bytes', () => {
    expect(cleanText('  hello\0world  ', 8)).toBe('hellowor');
  });

  it('sanitizes usernames to letters, numbers, and underscores max 25 chars', () => {
    expect(sanitizeUsername('Younus!@#_09_very_long_username_12345')).toBe(
      'Younus_09_very_long_usern'
    );
  });

  it('validates phone numbers, emails, domains, and password strength', () => {
    expect(validatePhone('+1', '415-555-0199')).toBe(true);
    expect(validatePhone('+1', '123')).toBe(false);
    expect(validatePhone('+1', 'abc-def-ghij')).toBe(false);

    expect(isValidEmail('director@lincoln.edu')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);

    expect(isValidDomain('https://lincoln.edu/about')).toBe(true);
    expect(isValidDomain('invalid-domain')).toBe(false);

    expect(getPasswordStrength('weak').score).toBeLessThan(2);
    expect(getPasswordStrength('Eqovely#2026!').score).toBeGreaterThanOrEqual(4);
  });
});

describe('TAX_ID_CONFIG institutional signup regression guard', () => {
  it('ensures every configured country and fallback displays the Tax ID field', () => {
    for (const [code, cfg] of Object.entries(TAX_ID_CONFIG)) {
      expect(cfg.show, `Dial code ${code} must have show: true`).toBe(true);
      expect(cfg.label.length).toBeGreaterThan(0);
    }

    const fallback = getTaxIdConfig('+999');
    expect(fallback.show).toBe(true);
    expect(fallback.required).toBe(true);
  });
});
