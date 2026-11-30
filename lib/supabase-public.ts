import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Anonymous, cookie-free Supabase client for public server-rendered pages
 * (home, player profiles, sitemap). It sees exactly what a logged-out visitor
 * sees, and because it reads no cookies the pages can be cached and revalidated.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
