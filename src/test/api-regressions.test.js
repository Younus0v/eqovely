import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  checkUsernameAvailable,
  deleteListingAndPhotos,
  moderateListing,
} from '../lib/api';

const mockUpdate = vi.fn();
const mockDeleteEq = vi.fn();
const mockIlike = vi.fn();
const mockStorageRemove = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn((table) => {
      if (table === 'listings') {
        return {
          update: (patch) => {
            mockUpdate(patch);
            return {
              eq: () => ({
                select: () => ({
                  single: () => Promise.resolve({ data: { id: 'l-1', ...patch }, error: null }),
                }),
              }),
            };
          },
          delete: () => ({
            eq: (...args) => mockDeleteEq(...args),
          }),
        };
      }
      if (table === 'profiles') {
        return {
          select: () => ({
            ilike: (...args) => {
              mockIlike(...args);
              return { limit: () => Promise.resolve({ data: [], error: null }) };
            },
          }),
        };
      }
      return {};
    }),
    storage: {
      from: () => ({
        remove: (...args) => mockStorageRemove(...args),
      }),
    },
  },
}));

describe('API regression tests (moderation status preservation, wildcard escaping, safe delete)', () => {
  beforeEach(() => {
    mockUpdate.mockReset();
    mockDeleteEq.mockReset();
    mockIlike.mockReset();
    mockStorageRemove.mockReset().mockResolvedValue({ data: [], error: null });
  });

  it('preserves pending/transferred listing status when admin approves a flagged listing', async () => {
    await moderateListing('l-1', 'approved', 'Looks valid', 'pending');
    expect(mockUpdate).toHaveBeenLastCalledWith({
      moderation_status: 'approved',
      moderation_note: 'Looks valid',
    });

    await moderateListing('l-1', 'approved', 'Restored', 'removed');
    expect(mockUpdate).toHaveBeenLastCalledWith({
      moderation_status: 'approved',
      moderation_note: 'Restored',
      status: 'available',
    });

    await moderateListing('l-1', 'removed', 'Policy violation', 'pending');
    expect(mockUpdate).toHaveBeenLastCalledWith({
      moderation_status: 'removed',
      moderation_note: 'Policy violation',
      status: 'removed',
    });
  });

  it('escapes LIKE wildcards (_ and %) when checking username availability', async () => {
    const ok = await checkUsernameAvailable('john_doe%1');
    expect(ok).toBe(true);
    expect(mockIlike).toHaveBeenCalledWith('username', 'john\\_doe\\%1');
  });

  it('deletes the listing DB row BEFORE removing storage photos so DB errors never orphan broken images', async () => {
    mockDeleteEq.mockResolvedValueOnce({ error: new Error('RLS denied') });
    await expect(
      deleteListingAndPhotos({
        id: 'l-1',
        images: ['https://demo.supabase.co/storage/v1/object/public/listing-photos/u1/a.webp'],
      })
    ).rejects.toThrow('RLS denied');
    expect(mockStorageRemove).not.toHaveBeenCalled();

    mockDeleteEq.mockResolvedValueOnce({ error: null });
    await deleteListingAndPhotos({
      id: 'l-1',
      images: ['https://demo.supabase.co/storage/v1/object/public/listing-photos/u1/a.webp'],
    });
    expect(mockStorageRemove).toHaveBeenCalledWith(['u1/a.webp']);
  });
});
