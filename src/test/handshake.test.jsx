import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  MedicalReasonModal,
  OwnerVerifyModal,
  RecipientPinModal,
} from '../features/listings/TransferModals';
import ListingForm from '../features/listings/ListingForm';
import { ToastProvider } from '../contexts/ToastContext';

const verifyTransferPinMock = vi.fn();
const createListingMock = vi.fn();

vi.mock('../lib/api', () => ({
  verifyTransferPin: (...args) => verifyTransferPinMock(...args),
  createListing: (...args) => createListingMock(...args),
  uploadListingImage: vi.fn(),
}));

describe('PIN transfer handshake & listing form', () => {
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

    expect(screen.getByText(/item claimed!/i)).toBeInTheDocument();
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

    // Non-numeric characters are stripped automatically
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

    expect(await screen.findByText(/transfer verified!/i)).toBeInTheDocument();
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

  it('enforces the 5-word minimum in MedicalReasonModal', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <MedicalReasonModal
        listingTitle="First Aid Kits"
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />
    );

    const textarea = screen.getByLabelText(/reason for requesting medical supplies/i);
    const submitBtn = screen.getByRole('button', { name: /submit request & claim/i });

    await user.type(textarea, 'Need kits');
    expect(submitBtn).toBeDisabled();

    await user.clear(textarea);
    await user.type(
      textarea,
      'Our community school clinic needs first aid kits for students.'
    );
    expect(submitBtn).toBeEnabled();

    await user.click(submitBtn);
    expect(onSubmit).toHaveBeenCalledWith(
      'Our community school clinic needs first aid kits for students.'
    );
  });

  it('renders ListingForm safely for both recipients and donors without hooks violations', () => {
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
      screen.getByText(/only donor accounts can publish new items/i)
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
    expect(screen.getByRole('button', { name: /publish listing/i })).toBeInTheDocument();
  });
});
