import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { fail } from '@/lib/server/http';
import { devError, devLog } from '@/lib/server/logger';

let cachedClient: SupabaseClient | null = null;
let cachedUrl = '';

const devSupabaseFetch: typeof fetch = async (input, init) => {
  if (process.env.NODE_ENV === 'production') {
    return fetch(input, init);
  }
  const started = Date.now();
  const method = init?.method || (input instanceof Request ? input.method : 'GET');
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  let target = rawUrl;
  try {
    const u = new URL(rawUrl);
    target = `${u.pathname}${u.search}`;
  } catch {
    // Keep raw URL fallback
  }
  try {
    const res = await fetch(input, init);
    const ms = Date.now() - started;
    if (!res.ok) {
      const detail = await res.clone().text().catch(() => '');
      devError('SUPABASE', `${method} ${target} -> ${res.status} (${ms}ms)`, detail.slice(0, 500));
    } else {
      devLog('SUPABASE', `${method} ${target} -> ${res.status} (${ms}ms)`);
    }
    return res;
  } catch (err) {
    const ms = Date.now() - started;
    devError('SUPABASE', `${method} ${target} FAILED (${ms}ms)`, err);
    throw err;
  }
};

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return Boolean(url && serviceKey);
}

export function getSupabaseAdmin(): SupabaseClient {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!url || !serviceKey) {
    fail(
      503,
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local (or Vercel environment variables).'
    );
  }

  if (!cachedClient || cachedUrl !== url) {
    cachedUrl = url;
    cachedClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: devSupabaseFetch,
      },
    });
  }

  return cachedClient;
}
