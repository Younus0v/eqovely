import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import ErrorBoundary from '../components/ErrorBoundary';
import {
  reportClientError,
  resetMonitoringStateForTest,
  scrubSensitiveText,
} from '../lib/monitoring';

const insertMock = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { user: { id: 'u-123' } } } }),
    },
    from: vi.fn(() => ({
      insert: (...args) => insertMock(...args),
    })),
  },
}));

function CrashingWidget() {
  throw new Error('Render crash for alice@example.com with PIN 482910');
}

describe('client error monitoring & ErrorBoundary', () => {
  beforeEach(() => {
    insertMock.mockReset().mockResolvedValue({ error: null });
    resetMonitoringStateForTest();
  });

  it('scrubs emails, JWTs, Bearer tokens, and 6-digit PINs before logging', () => {
    const raw =
      'Auth failed for user@school.edu using Bearer secret123 token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc123 pin 482910';
    const clean = scrubSensitiveText(raw);
    expect(clean).not.toContain('user@school.edu');
    expect(clean).not.toContain('secret123');
    expect(clean).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(clean).not.toContain('482910');
    expect(clean).toContain('[email-redacted]');
    expect(clean).toContain('[pin-redacted]');
  });

  it('deduplicates identical errors, ignores benign browser noise, and caps reports per session', async () => {
    expect(await reportClientError(new Error('ResizeObserver loop limit exceeded'))).toBe(false);
    expect(await reportClientError('Script error.')).toBe(false);
    expect(insertMock).not.toHaveBeenCalled();

    // Identical error reported twice -> only inserted once
    expect(await reportClientError(new Error('Timeout fetching feed'), { source: 'window_error' })).toBe(true);
    expect(await reportClientError(new Error('Timeout fetching feed'), { source: 'window_error' })).toBe(false);
    expect(insertMock).toHaveBeenCalledTimes(1);

    // Cap at 5 total reports per session
    for (let i = 2; i <= 7; i++) {
      await reportClientError(new Error(`Distinct crash #${i}`), { source: 'manual' });
    }
    expect(insertMock).toHaveBeenCalledTimes(5);
  });

  it('catches React render crashes in ErrorBoundary and reports scrubbed payload', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <CrashingWidget />
      </ErrorBoundary>
    );

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();

    await waitFor(() => expect(insertMock).toHaveBeenCalledTimes(1));
    const [payload] = insertMock.mock.calls[0];
    expect(payload.source).toBe('error_boundary');
    expect(payload.message).not.toContain('alice@example.com');
    expect(payload.message).not.toContain('482910');
    expect(payload.message).toContain('[email-redacted]');
    expect(payload.message).toContain('[pin-redacted]');
    expect(payload.user_id).toBe('u-123');

    consoleSpy.mockRestore();
  });
});
