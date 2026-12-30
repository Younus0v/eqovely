import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { copyToClipboard } from '../lib/format';
import NotificationBell from '../features/chat/NotificationBell';
import ListingDetailModal from '../features/listings/ListingDetailModal';
import { OwnerVerifyModal } from '../features/listings/TransferModals';

const mockNotifsData = vi.fn();
const mockVerifyPin = vi.fn();

const mockChannel = {
  on: vi.fn().mockReturnThis(),
  subscribe: vi.fn().mockReturnThis(),
};

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn((table) => {
      if (table === 'notifications') {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: () => mockNotifsData(),
              }),
            }),
          }),
          update: () => ({
            eq: () => Promise.resolve({ error: null }),
            in: () => Promise.resolve({ error: null }),
          }),
        };
      }
      return {};
    }),
    channel: vi.fn(() => mockChannel),
    removeChannel: vi.fn(),
  },
}));

vi.mock('../lib/api', () => ({
  fetchListingContact: vi.fn().mockResolvedValue(null),
  verifyTransferPin: (...args) => mockVerifyPin(...args),
}));

describe('Deep audit regression tests', () => {
  beforeEach(() => {
    mockNotifsData.mockReset();
    mockVerifyPin.mockReset();
  });

  it('copyToClipboard handles rejected clipboard permissions without throwing', async () => {
    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('Permission denied')) },
    });
    const execMock = vi.fn().mockReturnValue(false);
    document.execCommand = execMock;

    const ok = await copyToClipboard('https://eqovely.vercel.app');
    expect(ok).toBe(false);

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: originalClipboard,
    });
  });

  it('NotificationBell routes Donor-claimed notifications to Claimed and Donor-owned ones to My Listings', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    mockNotifsData.mockResolvedValue({
      data: [
        {
          id: 'n-1',
          type: 'transfer',
          message: 'Your 6-digit pickup code for "Dell Laptops" was verified by Northside Corp. Handoff recorded!',
          read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: 'n-2',
          type: 'claim',
          message: 'Lincoln High claimed your item "Office Desks". Coordinate pickup within 7 days.',
          read: false,
          created_at: new Date().toISOString(),
        },
      ],
      error: null,
    });

    render(<NotificationBell user={{ id: 'donor-1' }} isDonor onNavigate={onNavigate} />);

    // Open dropdown
    const bellBtn = await screen.findByRole('button', { name: /notifications \(2 unread\)/i });
    await user.click(bellBtn);

    // Click donor-as-claimer notification -> routes to 'claimed'
    await user.click(await screen.findByText(/your 6-digit pickup code/i));
    expect(onNavigate).toHaveBeenLastCalledWith('claimed');

    // Reopen and click donor-as-owner notification -> routes to 'mylistings'
    await user.click(screen.getByRole('button', { name: /notifications/i }));
    await user.click(await screen.findByText(/lincoln high claimed your item/i));
    expect(onNavigate).toHaveBeenLastCalledWith('mylistings');
  });

  it('ListingDetailModal clamps photo index across listing switches and stays open when claim fails', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onClaimRequest = vi.fn().mockResolvedValue(false);

    const multiPhotoListing = {
      id: 'l-multi',
      title: 'Projector Bundle',
      category: 'Technology',
      condition: 'Good',
      status: 'available',
      owner_id: 'other-user',
      images: [
        'https://demo.supabase.co/storage/v1/object/public/listing-photos/u1/1.webp',
        'https://demo.supabase.co/storage/v1/object/public/listing-photos/u1/2.webp',
      ],
    };
    const singlePhotoListing = {
      ...multiPhotoListing,
      id: 'l-single',
      title: 'Single Desk',
      images: ['https://demo.supabase.co/storage/v1/object/public/listing-photos/u1/only.webp'],
    };

    const { rerender } = render(
      <ListingDetailModal
        listing={multiPhotoListing}
        user={{ id: 'me-1' }}
        onClose={onClose}
        onClaimRequest={onClaimRequest}
      />
    );

    // Advance to photo 2
    await user.click(screen.getByRole('button', { name: /next photo/i }));
    expect(screen.getByAltText('Projector Bundle')).toHaveAttribute('src', multiPhotoListing.images[1]);

    // Switch immediately to single-photo listing — must never render undefined src
    rerender(
      <ListingDetailModal
        listing={singlePhotoListing}
        user={{ id: 'me-1' }}
        onClose={onClose}
        onClaimRequest={onClaimRequest}
      />
    );
    expect(screen.getByAltText('Single Desk')).toHaveAttribute('src', singlePhotoListing.images[0]);

    // Failed claim (returns false) must NOT close the modal
    await user.click(screen.getByRole('button', { name: /claim this item/i }));
    await waitFor(() => expect(onClaimRequest).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('OwnerVerifyModal still fires onVerified once if user closes early during success state', async () => {
    const user = userEvent.setup();
    const onVerified = vi.fn();
    const onClose = vi.fn();
    mockVerifyPin.mockResolvedValueOnce({ ok: true, status: 'transferred' });

    render(
      <OwnerVerifyModal
        listing={{ id: 'list-7', title: 'Monitor Lot', category: 'Technology' }}
        onVerified={onVerified}
        onClose={onClose}
      />
    );

    await user.type(screen.getByLabelText(/6-digit recipient pickup pin/i), '654321');
    await user.click(screen.getByRole('button', { name: /complete transfer/i }));

    expect(await screen.findByText(/transfer verified/i)).toBeInTheDocument();

    // User immediately clicks close button before the 1300ms timer fires
    await user.click(screen.getByRole('button', { name: /close pin verification dialog/i }));
    expect(onVerified).toHaveBeenCalledTimes(1);
    expect(onVerified).toHaveBeenCalledWith('list-7', { ok: true, status: 'transferred' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
