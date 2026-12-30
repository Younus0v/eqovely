import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ListingsCatalog from '../features/listings/ListingsCatalog';
import { ToastProvider } from '../contexts/ToastContext';

const fetchListingsPageMock = vi.fn();
const fetchMyFlaggedIdsMock = vi.fn();
const fetchSavedListingIdsMock = vi.fn();
const toggleSavedListingMock = vi.fn();
const claimListingMock = vi.fn();

vi.mock('../lib/api', () => ({
  LISTINGS_PAGE_SIZE: 60,
  fetchListingById: vi.fn().mockResolvedValue(null),
  fetchListingsPage: (...args) => fetchListingsPageMock(...args),
  fetchMyFlaggedIds: (...args) => fetchMyFlaggedIdsMock(...args),
  fetchSavedListingIds: (...args) => fetchSavedListingIdsMock(...args),
  toggleSavedListing: (...args) => toggleSavedListingMock(...args),
  claimListing: (...args) => claimListingMock(...args),
  fetchListingContact: vi.fn().mockResolvedValue(null),
  toggleListingFlag: vi.fn().mockResolvedValue(true),
  deleteListingAndPhotos: vi.fn().mockResolvedValue(undefined),
  updateListingDetails: vi.fn(),
}));

const SAMPLE_LISTINGS = [
  {
    id: 'item-1',
    title: 'Dell Latitude Laptops',
    description: '10 working school laptops',
    category: 'Technology',
    condition: 'Good',
    pickup_method: 'Local Pickup',
    quantity: 10,
    location: 'Riyadh',
    country: 'Saudi Arabia',
    region_country: 'Middle East',
    owner_id: 'donor-a',
    owner_org_name: 'TechCo',
    owner_transfers_completed: 5,
    status: 'available',
    created_at: new Date().toISOString(),
  },
  {
    id: 'item-2',
    title: 'Damaged Office Printer',
    description: 'Needs ink roller repair',
    category: 'Office Supplies',
    condition: 'Bad',
    pickup_method: 'Shipping Available',
    quantity: 1,
    location: 'Boston',
    country: 'United States',
    region_country: 'North America',
    owner_id: 'donor-b',
    owner_username: 'boston_donor',
    owner_transfers_completed: 1,
    status: 'pending',
    claimer_id: 'someone-else',
    created_at: new Date().toISOString(),
  },
  {
    id: 'item-3',
    title: 'Already Transferred Desks',
    category: 'Furniture',
    condition: 'Good',
    pickup_method: 'Local Pickup',
    quantity: 4,
    owner_id: 'donor-c',
    status: 'transferred',
    created_at: new Date().toISOString(),
  },
];

describe('ListingsCatalog filtering, claiming, bookmarks, and server pagination', () => {
  beforeEach(() => {
    fetchListingsPageMock.mockReset();
    fetchMyFlaggedIdsMock.mockReset().mockResolvedValue(new Set());
    fetchSavedListingIdsMock.mockReset().mockResolvedValue(new Set());
    toggleSavedListingMock.mockReset();
    claimListingMock.mockReset();
  });

  it('shows available + pending items, hides transferred items, and filters by condition, region, and pickup', async () => {
    const user = userEvent.setup();
    fetchListingsPageMock.mockResolvedValueOnce({
      rows: SAMPLE_LISTINGS,
      total: 3,
      hasMore: false,
    });

    render(
      <ToastProvider>
        <ListingsCatalog user={{ id: 'viewer-1', account_type: 'Individual Recipient' }} />
      </ToastProvider>
    );

    expect(await screen.findByText('Dell Latitude Laptops')).toBeInTheDocument();
    expect(screen.getByText('Damaged Office Printer')).toBeInTheDocument();
    expect(screen.queryByText('Already Transferred Desks')).not.toBeInTheDocument();
    expect(screen.queryByText(/^FREE$/)).not.toBeInTheDocument();

    // Filter by Condition: Bad
    await user.selectOptions(screen.getByLabelText(/filter by condition/i), 'Bad');
    expect(screen.queryByText('Dell Latitude Laptops')).not.toBeInTheDocument();
    expect(screen.getByText('Damaged Office Printer')).toBeInTheDocument();

    // Clear filters and filter by Region: Middle East
    await user.click(screen.getByRole('button', { name: /clear all/i }));
    await user.selectOptions(screen.getByLabelText(/filter by region/i), 'Middle East');
    expect(screen.getByText('Dell Latitude Laptops')).toBeInTheDocument();
    expect(screen.queryByText('Damaged Office Printer')).not.toBeInTheDocument();

    // Keyboard "/" focuses search input when outside form controls
    document.activeElement?.blur();
    await user.keyboard('/');
    expect(screen.getByLabelText(/search listings/i)).toHaveFocus();
  });

  it('claims an available listing, opens RecipientPinModal with 6-digit code, and keeps item in feed as pending', async () => {
    const user = userEvent.setup();
    fetchListingsPageMock.mockResolvedValueOnce({
      rows: [SAMPLE_LISTINGS[0]],
      total: 1,
      hasMore: false,
    });
    claimListingMock.mockResolvedValueOnce({ ok: true, pin: '739204', status: 'pending' });

    render(
      <ToastProvider>
        <ListingsCatalog user={{ id: 'claimer-2', account_type: 'Individual Donor' }} />
      </ToastProvider>
    );

    expect(await screen.findByText('Dell Latitude Laptops')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^claim$/i }));

    expect(claimListingMock).toHaveBeenCalledWith('item-1');
    expect(await screen.findByLabelText('Your pickup PIN is 739204')).toBeInTheDocument();
    // Claimed item stays visible in the feed with Claimed by You badge until PIN-verified
    expect(screen.getByText('Claimed by You')).toBeInTheDocument();
  });

  it('toggles saved bookmark optimistically and rolls back cleanly on API failure', async () => {
    const user = userEvent.setup();
    fetchListingsPageMock.mockResolvedValueOnce({
      rows: [SAMPLE_LISTINGS[0]],
      total: 1,
      hasMore: false,
    });
    toggleSavedListingMock.mockRejectedValueOnce(new Error('Network offline'));

    render(
      <ToastProvider>
        <ListingsCatalog user={{ id: 'saver-3', account_type: 'Individual Recipient' }} />
      </ToastProvider>
    );

    expect(await screen.findByText('Dell Latitude Laptops')).toBeInTheDocument();
    const saveBtn = screen.getByRole('button', { name: /save listing/i });
    expect(saveBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByText(/network offline/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /save listing/i })).toHaveAttribute('aria-pressed', 'false');
  });

  it('loads additional pages from the server when clicking Load older listings', async () => {
    const user = userEvent.setup();
    fetchListingsPageMock
      .mockResolvedValueOnce({
        rows: [SAMPLE_LISTINGS[0]],
        total: 2,
        hasMore: true,
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 'item-page-2',
            title: 'Classroom Whiteboard',
            category: 'Educational Materials',
            condition: 'New',
            pickup_method: 'Local Pickup',
            quantity: 2,
            owner_id: 'donor-z',
            status: 'available',
            created_at: new Date().toISOString(),
          },
        ],
        total: 2,
        hasMore: false,
      });

    render(
      <ToastProvider>
        <ListingsCatalog user={{ id: 'pager-4', account_type: 'Individual Recipient' }} />
      </ToastProvider>
    );

    expect(await screen.findByText('Dell Latitude Laptops')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /load older listings/i }));

    expect(await screen.findByText('Classroom Whiteboard')).toBeInTheDocument();
    expect(fetchListingsPageMock).toHaveBeenNthCalledWith(2, { offset: 1, limit: 60 });
  });

  it('pre-filters to a local community from initialLocation (?loc=...) and offers Copy local link + Local Area pills', async () => {
    const user = userEvent.setup();
    fetchListingsPageMock.mockResolvedValueOnce({
      rows: SAMPLE_LISTINGS,
      total: 3,
      hasMore: false,
    });
    const onClearInitialLocation = vi.fn();

    render(
      <ToastProvider>
        <ListingsCatalog
          user={{ id: 'local-5', account_type: 'Individual Recipient' }}
          initialLocation="Boston"
          onClearInitialLocation={onClearInitialLocation}
        />
      </ToastProvider>
    );

    // Filtered automatically to Boston (item-2), hiding Riyadh (item-1)
    expect(await screen.findByText('Damaged Office Printer')).toBeInTheDocument();
    expect(screen.queryByText('Dell Latitude Laptops')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /copy local link/i })).toBeInTheDocument();

    // Clicking the Riyadh local area pill switches immediately to Riyadh items
    await user.click(screen.getByRole('button', { name: /riyadh \(1\)/i }));
    expect(screen.getByText('Dell Latitude Laptops')).toBeInTheDocument();
    expect(screen.queryByText('Damaged Office Printer')).not.toBeInTheDocument();

    // Clear all resets area filter and invokes onClearInitialLocation
    await user.click(screen.getByRole('button', { name: /clear all/i }));
    expect(onClearInitialLocation).toHaveBeenCalled();
  });
});
