import { describe, expect, it } from 'vitest';
import { extractStoragePath, parseListingImages, timeAgo } from '../lib/format';
import { inferRegionFromCountry } from '../lib/constants';

describe('formatting and location helpers', () => {
  it('parses array images, JSON string images, and strips unsafe URLs', () => {
    expect(
      parseListingImages({
        images: ['https://cdn.example.com/a.jpg', 'javascript:alert(1)'],
      })
    ).toEqual(['https://cdn.example.com/a.jpg']);

    expect(
      parseListingImages({
        image_url: JSON.stringify(['https://cdn.example.com/b.webp']),
      })
    ).toEqual(['https://cdn.example.com/b.webp']);

    expect(parseListingImages({ image_url: 'https://cdn.example.com/single.jpg' })).toEqual([
      'https://cdn.example.com/single.jpg',
    ]);
  });

  it('extracts Supabase Storage relative paths cleanly', () => {
    expect(
      extractStoragePath(
        'https://demo.supabase.co/storage/v1/object/public/listing-photos/user-1/photo%201.webp',
        'listing-photos'
      )
    ).toBe('user-1/photo 1.webp');
    expect(extractStoragePath('https://other.site/a.jpg', 'listing-photos')).toBeNull();
  });

  it('formats relative timestamps and maps countries to regions accurately', () => {
    expect(timeAgo(new Date().toISOString())).toBe('just now');
    expect(timeAgo(new Date(Date.now() - 5 * 60_000).toISOString())).toBe('5m ago');
    expect(timeAgo(new Date(Date.now() - 3 * 3_600_000).toISOString())).toBe('3h ago');
    expect(timeAgo(new Date(Date.now() - 4 * 86_400_000).toISOString())).toBe('4d ago');

    expect(inferRegionFromCountry('Saudi Arabia')).toBe('Middle East');
    expect(inferRegionFromCountry('United States')).toBe('North America');
    expect(inferRegionFromCountry('Kenya')).toBe('Africa');
    expect(inferRegionFromCountry('Unknown Country')).toBe('');
  });
});
