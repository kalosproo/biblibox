'use client';

import { createBrowserClient } from '@supabase/ssr';
import { publicSupabaseConfig } from './config';
import type { Database } from './database.types';

export function browserClient() {
  const config = publicSupabaseConfig();
  if (!config) throw new Error('Configure the Supabase URL and publishable key.');
  return createBrowserClient<Database>(config.url, config.key);
}
