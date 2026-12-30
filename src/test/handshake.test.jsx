import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  OwnerVerifyModal,
  RecipientPinModal,
} from '../features/listings/TransferModals';
import ListingForm from '../features/listings/ListingForm';
import ListingDetailModal from '../features/listings/ListingDetailModal';
import { ToastProvider } from '../contexts/ToastContext';

const verifyTransferPinMock = vi.fn();
const createListingMock = vi.fn();

vi.mock('../lib/api', () => ({
  verifyTransferPin: (...args) => verifyTransferPinMock(...args),
  createListing: (...args) => createListingMock(...args),
  uploadListingPhoto: vi.fn(),
  fetchListingContact: vi.fn().mockResolvedValue(null),
}));

describe('PIN transfer handshake, public preview, and listing form', () => {
  beforeEach(() => {
    verifyTransferPinMock.mockReset();
    createListingMock.mockReset();
  });

  it('displays the 6-digit private pickup PIN in RecipientPinModal', () => {
    render(
      <RecipientPinModal
        pin="482910"
        listing={{ id: 'list-1', title: 'Lab Microscopes', owner_org_name: 'BioLab' }}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/item claimed/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Your pickup PIN is 482910')).toBeInTheDocument();
    expect(screen.getByText(/only you can see this pin/i)).toBeInTheDocument();
  });

  it('verifies a 6-digit PIN server-side via OwnerVerifyModal and handles lockout errors', async () => {
    const user = userEvent.setup();
    const lockedError = new Error('Too many invalid PIN attempts. This claim has been locked.');
    lockedError.details = { locked: true };
    verifyTransferPinMock.mockRejectedValueOnce(lockedError);

    const onVerified = vi.fn();
    render(
      <OwnerVerifyModal
        listing={{ id: 'list-1', title: 'Lab Microscopes' }}
        onVerified={onVerified}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/6-digit recipient pickup pin/i);
    const submitBtn = screen.getByRole('button', { name: /complete transfer/i });
    expect(submitBtn).toBeDisabled();

    await user.type(input, '12a34b56');
    expect(input).toHaveValue('123456');
    expect(submitBtn).toBeEnabled();

    await user.click(submitBtn);

    expect(
      await screen.findByText(/too many invalid pin attempts/i)
    ).toBeInTheDocument();
    expect(input).toBeDisabled();
    expect(onVerified).not.toHaveBeenCalled();
  });

  it('completes transfer when server accepts the PIN', async () => {
    const user = userEvent.setup();
    verifyTransferPinMock.mockResolvedValueOnce({
      verified: true,
      listing_id: 'list-1',
    });

    const onVerified = vi.fn();
    const onClose = vi.fn();
    render(
      <OwnerVerifyModal
        listing={{ id: 'list-1', title: 'Lab Microscopes' }}
        onVerified={onVerified}
        onClose={onClose}
      />
    );

    await user.type(screen.getByLabelText(/6-digit recipient pickup pin/i), '482910');
    await user.click(screen.getByRole('button', { name: /complete transfer/i }));

    expect(await screen.findByText(/transfer verified/i)).toBeInTheDocument();
    expect(verifyTransferPinMock).toHaveBeenCalledWith('list-1', '482910');

    await waitFor(
      () => {
        expect(onVerified).toHaveBeenCalledWith('list-1', {
          verified: true,
          listing_id: 'list-1',
        });
      },
      { timeout: 2500 }
    );
  });

  it('renders ListingDetailModal for logged-out visitors with a sign-in CTA and zero PII', async () => {
    const user = userEvent.setup();
    const onRequireAuth = vi.fn();

    render(
      <ListingDetailModal
        listing={{
          id: 'l-99',
          title: 'Office Desks (Set of 6)',
          category: 'Furniture',
          condition: 'Good',
          pickup_method: 'Local Pickup',
          quantity: 6,
          location: 'Riyadh',
          country: 'Saudi Arabia',
          status: 'available',
        }}
        user={null}
        onClose={vi.fn()}
        onRequireAuth={onRequireAuth}
      />
    );

    expect(screen.getByText('Office Desks (Set of 6)')).toBeInTheDocument();
    expect(screen.getByText('Good')).toBeInTheDocument();
    expect(screen.getByText('Local Pickup')).toBeInTheDocument();
    expect(screen.queryByText(/^FREE$/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /whatsapp/i })).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /sign in to claim or message donor/i })
    );
    expect(onRequireAuth).toHaveBeenCalledTimes(1);
  });

  it('renders ListingForm safely with condition/pickup selectors and no high-liability categories', () => {
    const { rerender } = render(
      <ToastProvider>
        <ListingForm
          user={{
            id: 'u-recipient',
            username: 'lincoln_school',
            account_type: 'School/Non-Profit Recipient',
          }}
          onSuccess={vi.fn()}
        />
      </ToastProvider>
    );

    expect(
      screen.getByText(/while donor accounts publish new items/i)
    ).toBeInTheDocument();

    rerender(
      <ToastProvider>
        <ListingForm
          user={{
            id: 'u-donor',
            username: 'acme_lab',
            org_name: 'Acme Lab',
            account_type: 'Corporate/Lab Donor',
            region: 'North America',
          }}
          onSuccess={vi.fn()}
        />
      </ToastProvider>
    );

    expect(screen.getByLabelText(/item title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/condition/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^New$/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^Good$/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^Fair$/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^Bad$/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /like new/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/pickup \/ delivery option/i)).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /medical/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /food/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /publish listing/i })).toBeInTheDocument();
  });

  it('renders donor trust info, email-only contact, and colored Message Donor without Likes or FREE badge', async () => {
    const user = userEvent.setup();
    createListingMock.mockResolvedValueOnce({ id: 'new-1' });
    const apiModule = await import('../lib/api');
    apiModule.fetchListingContact.mockResolvedValueOnce({
      contact_email: 'donor@acmelab.org',
      contact_phone: '+15551234567',
    });

    render(
      <ListingDetailModal
        listing={{
          id: 'l-42',
          title: 'Classroom Chairs (Set of 12)',
          category: 'Furniture',
          condition: 'Good',
          pickup_method: 'Local Pickup',
          quantity: 12,
          owner_id: 'donor-1',
          owner_org_name: 'Acme Lab',
          owner_transfers_completed: 4,
          status: 'available',
        }}
        user={{ id: 'recipient-1', account_type: 'School/Non-Profit Recipient' }}
        onOpenChat={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Acme Lab')).toBeInTheDocument();
    expect(screen.getByText(/4 verified handoffs/i)).toBeInTheDocument();
    expect(await screen.findByText('donor@acmelab.org')).toBeInTheDocument();
    expect(screen.queryByText(/\+15551234567/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^FREE$/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /message donor/i })).toHaveClass('bg-[#2563EB]');
    expect(screen.queryByRole('button', { name: /^like$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/likes/i)).not.toBeInTheDocument();

    const onSuccess = vi.fn();
    render(
      <ToastProvider>
        <ListingForm
          user={{
            id: 'u-donor',
            username: 'acme_lab',
            org_name: 'Acme Lab',
            account_type: 'Corporate/Lab Donor',
            region: 'North America',
          }}
          onSuccess={onSuccess}
        />
      </ToastProvider>
    );

    await user.type(screen.getByLabelText(/item title/i), 'Used Whiteboard');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Office Supplies');
    await user.selectOptions(screen.getByLabelText(/condition/i), 'Bad');
    await user.selectOptions(screen.getByLabelText(/country/i), 'United States');
    await user.type(screen.getByLabelText(/city or area/i), 'Boston');
    await user.click(screen.getByLabelText(/safety, prohibited items/i));
    await user.click(screen.getByRole('button', { name: /publish listing/i }));

    await waitFor(() => expect(createListingMock).toHaveBeenCalledTimes(1));
    const [payload] = createListingMock.mock.calls[0];
    expect(payload.condition).toBe('Bad');
    expect(payload.location).toBe('Boston');
    expect(payload).not.toHaveProperty('city_zip');
    expect(payload).not.toHaveProperty('likes_count');
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});
