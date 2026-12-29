import { track } from '@vercel/analytics';

/**
 * Privacy-first, cookieless event tracking via Vercel Web Analytics.
 * Never pass PII (emails, phone numbers, usernames, or PINs) in properties.
 */
export function trackEvent(name, props = undefined) {
  try {
    if (typeof window === 'undefined') return;
    track(name, props);
  } catch {
    // Ignore analytics errors in offline/test environments
  }
}
