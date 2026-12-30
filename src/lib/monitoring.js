// Lightweight, privacy-first client error monitoring for Eqovely.
// Scrubs emails, JWTs, and 6-digit PINs, deduplicates identical errors,
// caps session volume, and logs uncaught crashes privately for Admin review.

import { supabase } from './supabase';

const MAX_REPORTS_PER_SESSION = 5;
const ALLOWED_SOURCES = new Set([
  'error_boundary',
  'window_error',
  'unhandled_rejection',
  'manual',
]);

let reportCount = 0;
const seenSignatures = new Set();
let listenersInstalled = false;

export function scrubSensitiveText(input, maxLen = 600) {
  if (!input) return '';
  return String(input)
    // Redact JWTs / Bearer tokens
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [redacted]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[jwt-redacted]')
    // Redact email addresses
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email-redacted]')
    // Redact standalone 6-digit pickup codes
    .replace(/\b\d{6}\b/g, '[pin-redacted]')
    .trim()
    .slice(0, maxLen);
}

export function resetMonitoringStateForTest() {
  reportCount = 0;
  seenSignatures.clear();
}

export async function reportClientError(error, { source = 'manual', componentStack = '' } = {}) {
  if (reportCount >= MAX_REPORTS_PER_SESSION) return false;

  const safeSource = ALLOWED_SOURCES.has(source) ? source : 'manual';
  const rawMessage =
    typeof error === 'string'
      ? error
      : error?.message || error?.reason?.message || String(error || 'Unknown error');
  const message = scrubSensitiveText(rawMessage, 600);
  if (!message) return false;

  // Ignore benign browser extension / resize observer noise
  if (/ResizeObserver loop|Script error\.?$/i.test(message)) {
    return false;
  }

  const signature = `${safeSource}::${message.slice(0, 140)}`;
  if (seenSignatures.has(signature)) return false;

  seenSignatures.add(signature);
  reportCount += 1;

  const rawStack = [error?.stack || error?.reason?.stack || '', componentStack]
    .filter(Boolean)
    .join('\n--- component stack ---\n');
  const stack = scrubSensitiveText(rawStack, 3000) || null;
  const route =
    typeof window !== 'undefined'
      ? scrubSensitiveText(`${window.location.pathname}${window.location.search}`, 300)
      : null;
  const userAgent =
    typeof navigator !== 'undefined'
      ? scrubSensitiveText(navigator.userAgent, 300)
      : null;

  try {
    let userId = null;
    try {
      const { data } = await supabase.auth.getSession();
      userId = data?.session?.user?.id || null;
    } catch {
      userId = null;
    }

    const res = await supabase.from('client_errors').insert({
      source: safeSource,
      message,
      stack,
      route,
      user_id: userId,
      user_agent: userAgent,
    });
    return !res?.error;
  } catch {
    // Monitoring must never break the application
    return false;
  }
}

export function initErrorMonitoring() {
  if (listenersInstalled || typeof window === 'undefined') return;
  listenersInstalled = true;

  window.addEventListener('error', (event) => {
    const err = event.error || event.message || 'Uncaught window error';
    reportClientError(err, { source: 'window_error' });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason || 'Unhandled promise rejection';
    reportClientError(reason, { source: 'unhandled_rejection' });
  });
}
