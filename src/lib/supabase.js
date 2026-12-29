import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL || 'https://dwpqeuuqfbmbuqpuufup.supabase.co';
// Normalize if an older .env still had a /rest/v1 suffix
export const SUPABASE_URL = rawUrl.replace(/\/rest\/v1\/?$/, '');

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_3jFNUbo6-lalVWwr0JOpdw_PwL9CQh2';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
