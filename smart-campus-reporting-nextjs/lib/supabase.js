import 'server-only';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  // Do not throw at import time during `next build`; pages will surface a clear
  // error at request time if the environment is not configured.
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      '[smart-campus] NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi.',
    );
  }
}

export const db = createClient(url || 'http://localhost:54321', serviceRoleKey || 'missing-key', {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

export const storageBucket = process.env.SUPABASE_STORAGE_BUCKET || 'report-photos';

export function assertDb(error, fallback = 'Terjadi kesalahan pada database.') {
  if (error) {
    const message = error.message || fallback;
    throw new Error(message);
  }
}
