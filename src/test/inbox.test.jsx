import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InboxView from '../features/chat/InboxView';
import { ToastProvider } from '../contexts/ToastContext';

const mockMessagesSelect = vi.fn();
const mockSendChatMessage = vi.fn();
const mockMarkMessagesAsRead = vi.fn();
const mockFetchProfilesByIds = vi.fn();

const mockChannel = {
  on: vi.fn().mockReturnThis(),
  subscribe: vi.fn().mockReturnThis(),
};

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn((table) => {
      if (table === 'messages') {
        return {
          select: () => ({
            or: () => ({
              order: () => ({
                limit: () => mockMessagesSelect(),
              }),
            }),
            eq: () => ({
              or: () => ({
                order: () => ({
                  limit: () => mockMessagesSelect(),
                }),
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          in: () => Promise.resolve({ data: [] }),
        }),
      };
    }),
    channel: vi.fn(() => mockChannel),
    removeChannel: vi.fn(),
  },
}));

vi.mock('../lib/api', () => ({
  fetchProfilesByIds: (...args) => mockFetchProfilesByIds(...args),
  markMessagesAsRead: (...args) => mockMarkMessagesAsRead(...args),
  sendChatMessage: (...args) => mockSendChatMessage(...args),
}));

const CURRENT_USER = {
  id: 'user-me',
  username: 'younus',
  org_name: 'Eqovely',
  avatar_url: '',
};

const INITIAL_THREAD_MSGS = [
  {
    id: 'msg-1',
    listing_id: 'list-10',
    sender_id: 'user-other',
    sender_name: 'Lincoln High',
    receiver_id: 'user-me',
    message_text: 'Is the laptop still ready for pickup?',
    read_by: ['user-other'],
    created_at: new Date().toISOString(),
  },
];

describe('InboxView optimistic messaging and sidebar stability', () => {
  beforeEach(() => {
    mockMessagesSelect.mockReset();
    mockSendChatMessage.mockReset();
    mockMarkMessagesAsRead.mockReset().mockResolvedValue(undefined);
    mockFetchProfilesByIds.mockReset().mockResolvedValue(
      new Map([['user-other', { id: 'user-other', username: 'lincoln', org_name: 'Lincoln High', avatar_url: '' }]])
    );
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('loads threads without green Live badge, marks messages read, and sends optimistically without reloading the sidebar', async () => {
    const user = userEvent.setup();
    mockMessagesSelect
      .mockResolvedValueOnce({ data: INITIAL_THREAD_MSGS }) // initial thread load
      .mockResolvedValueOnce({ data: INITIAL_THREAD_MSGS }); // active thread messages load

    mockSendChatMessage.mockResolvedValueOnce({
      id: 'msg-saved-2',
      listing_id: 'list-10',
      sender_id: 'user-me',
      receiver_id: 'user-other',
      message_text: 'Yes, pickup at 3pm works!',
      read_by: ['user-me'],
      created_at: new Date().toISOString(),
    });

    render(
      <ToastProvider>
        <InboxView
          user={CURRENT_USER}
          allListings={[{ id: 'list-10', title: 'Dell Laptops', status: 'pending' }]}
        />
      </ToastProvider>
    );

    expect(await screen.findByText('Lincoln High')).toBeInTheDocument();
    expect(screen.queryByText(/^Live$/)).not.toBeInTheDocument();

    // Open thread
    await user.click(screen.getByRole('button', { name: /lincoln high/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Is the laptop still ready for pickup?').length).toBeGreaterThanOrEqual(2);
    });
    expect(mockMarkMessagesAsRead).toHaveBeenCalledTimes(1);

    const queriesBeforeSend = mockMessagesSelect.mock.calls.length;

    // Type and send a reply
    await user.type(screen.getByLabelText(/type a message/i), 'Yes, pickup at 3pm works!');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    // Appears in chat & sidebar preview immediately without re-querying all threads
    expect(await screen.findByText('Yes, pickup at 3pm works!')).toBeInTheDocument();
    expect(screen.getByText(/You: Yes, pickup at 3pm works!/)).toBeInTheDocument();
    expect(mockMessagesSelect.mock.calls.length).toBe(queriesBeforeSend);
  });

  it('rolls back optimistic message and restores input if sending fails', async () => {
    const user = userEvent.setup();
    mockMessagesSelect
      .mockResolvedValueOnce({ data: INITIAL_THREAD_MSGS })
      .mockResolvedValueOnce({ data: INITIAL_THREAD_MSGS });
    mockSendChatMessage.mockRejectedValueOnce(new Error('Connection dropped'));

    render(
      <ToastProvider>
        <InboxView
          user={CURRENT_USER}
          allListings={[{ id: 'list-10', title: 'Dell Laptops', status: 'pending' }]}
        />
      </ToastProvider>
    );

    await user.click(await screen.findByRole('button', { name: /lincoln high/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Is the laptop still ready for pickup?').length).toBeGreaterThanOrEqual(2);
    });

    const input = screen.getByLabelText(/type a message/i);
    await user.type(input, 'Retry this message');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByText(/connection dropped/i)).toBeInTheDocument();
    });
    expect(input).toHaveValue('Retry this message');
    // Sidebar preview must revert back to the last real message (not the failed optimistic message)
    expect(screen.queryByText(/You: Retry this message/)).not.toBeInTheDocument();
  });

  it('uses claimer_name when auto-opening a donor listing chat', async () => {
    mockMessagesSelect
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({ data: [] });

    render(
      <ToastProvider>
        <InboxView
          user={CURRENT_USER}
          allListings={[]}
          autoOpenListing={{
            id: 'list-99',
            title: 'Standing Desks',
            status: 'pending',
            owner_id: 'user-me',
            claimer_id: 'user-claimer',
            claimer_name: 'Oakridge Library',
          }}
        />
      </ToastProvider>
    );

    expect(await screen.findByText('Oakridge Library')).toBeInTheDocument();
    expect(screen.queryByText(/^Recipient$/)).not.toBeInTheDocument();
  });

  it('filters conversations cleanly using the sidebar search input', async () => {
    const user = userEvent.setup();
    mockMessagesSelect.mockResolvedValueOnce({ data: INITIAL_THREAD_MSGS });

    render(
      <ToastProvider>
        <InboxView
          user={CURRENT_USER}
          allListings={[{ id: 'list-10', title: 'Dell Laptops', status: 'pending' }]}
        />
      </ToastProvider>
    );

    expect(await screen.findByText('Lincoln High')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/search conversations/i), 'nonexistent');
    expect(screen.getByText(/no matching chats/i)).toBeInTheDocument();
  });
});
