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
import {
  CATEGORIES,
  PROHIBITED_ITEMS,
  TAX_ID_CONFIG,
  getTaxIdConfig,
} from '../lib/constants';
import {
  compressListingImage,
  computeResizedDimensions,
} from '../lib/imageCompress';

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

describe('domain safety and institutional signup guards', () => {
  it('excludes high-liability categories from CATEGORIES and lists them in PROHIBITED_ITEMS', () => {
    expect(CATEGORIES).not.toContain('Medical Supplies');
    expect(CATEGORIES).not.toContain('Food & Beverage');
    expect(CATEGORIES).not.toContain('Pets');
    expect(PROHIBITED_ITEMS.some((p) => /medical/i.test(p))).toBe(true);
    expect(PROHIBITED_ITEMS.some((p) => /food/i.test(p))).toBe(true);
  });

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

describe('client-side listing image compression', () => {
  it('scales oversized landscape and portrait images down without upscaling small photos', () => {
    expect(computeResizedDimensions(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
    expect(computeResizedDimensions(2000, 4000, 1280)).toEqual({ width: 640, height: 1280 });
    expect(computeResizedDimensions(800, 600, 1280)).toEqual({ width: 800, height: 600 });
    expect(computeResizedDimensions(0, 500, 1280)).toEqual({ width: 0, height: 0 });
  });

  it('keeps animated GIFs and lightweight images untouched', async () => {
    const gif = new File([new Uint8Array(200 * 1024)], 'anim.gif', { type: 'image/gif' });
    const smallJpg = new File([new Uint8Array(40 * 1024)], 'tiny.jpg', { type: 'image/jpeg' });
    expect(await compressListingImage(gif)).toBe(gif);
    expect(await compressListingImage(smallJpg)).toBe(smallJpg);
  });
});
