import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase client with the service role key. Used only by the
 * notification API routes to read push subscriptions, which no visitor can read.
 * Never import this from a client component.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
