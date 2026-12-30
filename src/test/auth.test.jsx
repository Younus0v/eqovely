import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthModal from '../features/auth/AuthModal';
import { ToastProvider } from '../contexts/ToastContext';

const signUpMock = vi.fn();
const signInWithPasswordMock = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: (...args) => signUpMock(...args),
      signInWithPassword: (...args) => signInWithPasswordMock(...args),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}));

vi.mock('../lib/api', () => ({
  checkUsernameAvailable: vi.fn().mockResolvedValue(true),
}));

function renderAuthModal(props = {}) {
  return render(
    <ToastProvider>
      <AuthModal onClose={vi.fn()} onSuccess={vi.fn()} {...props} />
    </ToastProvider>
  );
}

describe('AuthModal compact 2-step signup & sign-in flows', () => {
  beforeEach(() => {
    signUpMock.mockReset();
    signInWithPasswordMock.mockReset();
  });

  it('completes 2-step School/Non-Profit Recipient signup with Tax ID and Institution Website', async () => {
    const user = userEvent.setup();
    signUpMock.mockResolvedValue({
      data: { user: { id: 'user-1' }, session: null },
      error: null,
    });

    renderAuthModal();

    // Switch to Sign Up tab (Step 1 of 2)
    await user.click(screen.getByRole('tab', { name: /sign up/i }));

    await user.selectOptions(
      screen.getByLabelText(/account type/i),
      'School/Non-Profit Recipient'
    );
    await user.type(screen.getByLabelText(/username/i), 'lincoln_high');
    await user.type(screen.getByLabelText(/^email/i), 'admin@lincoln.edu');
    await user.type(screen.getByLabelText(/^password/i), 'StrongPass!2026');

    // Wait for debounced username availability check (400ms) to finish
    await waitFor(
      () => {
        expect(screen.getByLabelText(/username available/i)).toBeInTheDocument();
      },
      { timeout: 1500 }
    );

    // Advance to Step 2 of 2
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Regression check: both institutional verification inputs must render and be editable on Step 2
    const domainInput = screen.getByLabelText(/institution website/i);
    const taxIdInput = screen.getByLabelText(/ein \/ tax id number/i);
    expect(domainInput).toBeVisible();
    expect(taxIdInput).toBeVisible();

    await user.type(screen.getByLabelText(/organization name/i), 'Lincoln High School');
    await user.type(screen.getByLabelText(/city, neighborhood, or region/i), 'North America');
    await user.type(screen.getByLabelText(/phone number/i), '4155550199');
    await user.type(domainInput, 'lincoln.edu');
    await user.type(taxIdInput, '12-3456789');

    // Agree to Terms & Privacy
    await user.click(screen.getByLabelText(/terms of service/i));
    await user.click(screen.getByLabelText(/privacy policy/i));

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(signUpMock).toHaveBeenCalledTimes(1);
    });

    const callArg = signUpMock.mock.calls[0][0];
    expect(callArg.email).toBe('admin@lincoln.edu');
    expect(callArg.options.data.account_type).toBe('School/Non-Profit Recipient');
    expect(callArg.options.data.tax_id).toBe('12-3456789');
    expect(callArg.options.data.institution_domain).toBe('lincoln.edu');
  });

  it('rejects consumer email domains for institutional recipients on step 1', async () => {
    const user = userEvent.setup();
    renderAuthModal();

    await user.click(screen.getByRole('tab', { name: /sign up/i }));
    await user.selectOptions(
      screen.getByLabelText(/account type/i),
      'School/Non-Profit Recipient'
    );
    await user.type(screen.getByLabelText(/^email/i), 'someone@gmail.com');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(
      await screen.findByText(/institutional recipients must use an official \.edu, \.org, \.gov/i)
    ).toBeInTheDocument();
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it('shows a generic error on invalid sign-in credentials', async () => {
    const user = userEvent.setup();
    signInWithPasswordMock.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    renderAuthModal();

    await user.type(screen.getByLabelText(/^email/i), 'member@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'WrongPassword123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(
      await screen.findByText(/email or password is incorrect/i)
    ).toBeInTheDocument();
  });

  it('allows individual users to sign up cleanly without entering a phone number', async () => {
    const user = userEvent.setup();
    signUpMock.mockResolvedValue({
      data: { user: { id: 'user-2' }, session: { access_token: 'tok' } },
      error: null,
    });
    const onSuccess = vi.fn();
    renderAuthModal({ onSuccess });

    await user.click(screen.getByRole('tab', { name: /sign up/i }));
    await user.selectOptions(screen.getByLabelText(/account type/i), 'Individual Donor');
    await user.type(screen.getByLabelText(/username/i), 'brooklyn_alex');
    await user.type(screen.getByLabelText(/^email/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'StrongPass!2026');

    await waitFor(
      () => expect(screen.getByLabelText(/username available/i)).toBeInTheDocument(),
      { timeout: 1500 }
    );
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Leave Phone Number completely blank on Step 2
    await user.type(screen.getByLabelText(/city, neighborhood, or region/i), 'Brooklyn NY');
    await user.click(screen.getByLabelText(/terms of service/i));
    await user.click(screen.getByLabelText(/privacy policy/i));
    await user.click(screen.getByLabelText(/13 years of age/i));

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(signUpMock).toHaveBeenCalledTimes(1));
    expect(signUpMock.mock.calls[0][0].options.data.phone).toBe('');
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});
