import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MyListingsView from '../features/dashboard/MyListingsView';
import ClaimedItemsView from '../features/dashboard/ClaimedItemsView';
import AdminModerationView from '../features/admin/AdminModerationView';
import { ToastProvider } from '../contexts/ToastContext';

const fetchMyListingsMock = vi.fn();
const fetchClaimedListingsWithPinsMock = vi.fn();
const cancelPendingClaimMock = vi.fn();
const fetchAdminModerationDataMock = vi.fn();
const moderateListingMock = vi.fn();
const setInstitutionVerifiedMock = vi.fn();
const clearClientErrorsMock = vi.fn();

vi.mock('../lib/api', () => ({
  fetchMyListings: (...args) => fetchMyListingsMock(...args),
  fetchClaimedListingsWithPins: (...args) => fetchClaimedListingsWithPinsMock(...args),
  cancelPendingClaim: (...args) => cancelPendingClaimMock(...args),
  deleteListingAndPhotos: vi.fn(),
  updateListingDetails: vi.fn(),
  verifyTransferPin: vi.fn(),
  fetchAdminModerationData: (...args) => fetchAdminModerationDataMock(...args),
  moderateListing: (...args) => moderateListingMock(...args),
  setInstitutionVerified: (...args) => setInstitutionVerifiedMock(...args),
  clearClientErrors: (...args) => clearClientErrorsMock(...args),
  runAdminReleaseExpiredClaims: vi.fn().mockResolvedValue({ released: 0 }),
  runAdminCleanupOrphanStorage: vi.fn().mockResolvedValue({ total_removed: 0 }),
}));

describe('MyListingsView, ClaimedItemsView, and AdminModerationView', () => {
  beforeEach(() => {
    fetchMyListingsMock.mockReset();
    fetchClaimedListingsWithPinsMock.mockReset();
    cancelPendingClaimMock.mockReset();
    fetchAdminModerationDataMock.mockReset();
    moderateListingMock.mockReset();
    setInstitutionVerifiedMock.mockReset();
    clearClientErrorsMock.mockReset();
  });

  it('shows claimer name, colored Message button, and releases claim cleanly in MyListingsView', async () => {
    const user = userEvent.setup();
    fetchMyListingsMock.mockResolvedValue([
      {
        id: 'my-1',
        title: 'iPhone XS Max',
        category: 'Technology',
        condition: 'Good',
        pickup_method: 'Local Pickup',
        quantity: 1,
        status: 'pending',
        claimer_id: 'rec-1',
        claimer_name: 'Lincoln High',
        created_at: new Date().toISOString(),
      },
    ]);
    cancelPendingClaimMock.mockResolvedValueOnce({ ok: true, status: 'available' });

    const onOpenChat = vi.fn();
    render(
      <ToastProvider>
        <MyListingsView
          user={{ id: 'donor-1', username: 'younus' }}
          onPostNew={vi.fn()}
          onOpenChat={onOpenChat}
        />
      </ToastProvider>
    );

    expect(await screen.findByText('iPhone XS Max')).toBeInTheDocument();
    expect(screen.getByText(/Lincoln High/)).toBeInTheDocument();

    const msgBtn = screen.getByRole('button', { name: /^message$/i });
    expect(msgBtn).toHaveClass('bg-[#2563EB]');
    await user.click(msgBtn);
    expect(onOpenChat).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /release claim/i }));
    await waitFor(() => expect(cancelPendingClaimMock).toHaveBeenCalledWith('my-1'));

    // Clicking delete opens confirmation dialog rather than deleting immediately
    await user.click(screen.getByRole('button', { name: /delete iphone xs max/i }));
    const confirmDialog = await screen.findByRole('dialog');
    expect(within(confirmDialog).getByText(/delete listing\?/i)).toBeInTheDocument();
    await user.click(within(confirmDialog).getByRole('button', { name: /cancel/i }));
  });

  it('renders 6-digit PIN and opens factual Transfer Record without lbs in ClaimedItemsView', async () => {
    const user = userEvent.setup();
    fetchClaimedListingsWithPinsMock.mockResolvedValueOnce([
      {
        id: 'c-1',
        title: 'Classroom Projectors',
        category: 'Technology',
        condition: 'Good',
        pickup_method: 'Local Pickup',
        quantity: 2,
        status: 'pending',
        owner_username: 'younus',
        claim: {
          pin_code: '654321',
          expires_at: new Date(Date.now() + 5 * 86_400_000).toISOString(),
        },
        created_at: new Date().toISOString(),
      },
      {
        id: 'c-2',
        title: 'Study Desks',
        category: 'Furniture',
        condition: 'Fair',
        pickup_method: 'Local Pickup',
        quantity: 4,
        status: 'transferred',
        owner_org_name: 'Northside Corp',
        created_at: new Date().toISOString(),
      },
    ]);

    render(
      <ToastProvider>
        <ClaimedItemsView
          user={{ id: 'rec-1', username: 'alex_school', org_name: 'Lincoln High' }}
          onBrowse={vi.fn()}
          onOpenChat={vi.fn()}
        />
      </ToastProvider>
    );

    expect(await screen.findByText('654321')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /message donor/i })).toHaveClass('bg-[#2563EB]');

    await user.click(screen.getByRole('button', { name: /view record/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/resource transfer verified/i)).toBeInTheDocument();
    expect(within(dialog).getByText('Northside Corp')).toBeInTheDocument();
    expect(within(dialog).getByText('Lincoln High')).toBeInTheDocument();
    expect(within(dialog).getByText('Fair')).toBeInTheDocument();
    expect(within(dialog).queryByText(/lbs/i)).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /close record/i }));

    // Clicking Cancel Claim opens confirmation dialog before forfeiting the PIN
    await user.click(screen.getByRole('button', { name: /cancel claim/i }));
    const cancelDialog = await screen.findByRole('dialog');
    expect(within(cancelDialog).getByText(/release this claim\?/i)).toBeInTheDocument();
    expect(cancelPendingClaimMock).not.toHaveBeenCalled();
    await user.click(within(cancelDialog).getByRole('button', { name: /keep claim/i }));
  });

  it('blocks non-admin access in AdminModerationView', () => {
    render(
      <ToastProvider>
        <AdminModerationView isAdmin={false} />
      </ToastProvider>
    );

    expect(screen.getByText(/administrator access required/i)).toBeInTheDocument();
    expect(fetchAdminModerationDataMock).not.toHaveBeenCalled();
  });

  it('renders factual impact metrics (no lbs), moderation actions, and Error Logs tab for admins', async () => {
    const user = userEvent.setup();
    fetchAdminModerationDataMock.mockResolvedValueOnce({
      listings: [
        {
          id: 'l-1',
          title: 'Office Monitors',
          category: 'Technology',
          quantity: 5,
          status: 'transferred',
          moderation_status: 'approved',
          flags: 0,
          created_at: new Date().toISOString(),
        },
        {
          id: 'l-2',
          title: 'Suspicious Listing',
          category: 'Other',
          quantity: 1,
          status: 'available',
          moderation_status: 'flagged',
          flags: 2,
          created_at: new Date().toISOString(),
        },
      ],
      flags: [{ id: 'f-1', listing_id: 'l-2', reason: 'Prohibited item' }],
      profiles: [
        {
          id: 'p-1',
          username: 'lincoln_admin',
          org_name: 'Lincoln High',
          account_type: 'School/Non-Profit Recipient',
          is_verified: false,
          transfers_completed: 1,
          created_at: new Date().toISOString(),
        },
      ],
      errors: [
        {
          id: 'err-1',
          source: 'window_error',
          message: 'TypeError: Cannot read properties of undefined',
          route: '/',
          created_at: new Date().toISOString(),
        },
      ],
    });
    clearClientErrorsMock.mockResolvedValueOnce(undefined);

    render(
      <ToastProvider>
        <AdminModerationView isAdmin />
      </ToastProvider>
    );

    expect(await screen.findByText(/units transferred/i)).toBeInTheDocument();
    expect(screen.queryByText(/lbs/i)).not.toBeInTheDocument();

    // Open Error Logs tab and clear errors
    await user.click(screen.getByRole('tab', { name: /error logs \(1\)/i }));
    expect(screen.getByText(/TypeError: Cannot read properties of undefined/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /clear all/i }));
    await waitFor(() => expect(clearClientErrorsMock).toHaveBeenCalledTimes(1));
  });
});
