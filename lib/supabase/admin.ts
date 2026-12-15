import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key?.startsWith('sb_secret_')) throw new Error('Configure the Supabase secret key.');
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
