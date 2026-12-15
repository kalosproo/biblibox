import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import { loadEntries } from './entries';
import { publicSupabaseConfig } from './supabase/config';
import type { Database } from './supabase/database.types';
import { username } from './validation/profile';

export function publicClient() {
  const config = publicSupabaseConfig();
  return config ? createClient<Database>(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  }) : null;
}

export const getPublicProfile = cache(async (name: string) => {
  const parsed = username.safeParse(name);
  const db = publicClient();
  if (!db || !parsed.success) return null;
  const { data, error } = await db.from('profiles').select('id,username,display_name,bio,avatar_path')
    .eq('username', parsed.data).eq('is_public', true).eq('is_hidden', false).maybeSingle();
  if (error) throw new Error('Could not load the public profile.');
  return data ? { db, profile: data } : null;
});

export async function getPublicCollection(name: string) {
  const result = await getPublicProfile(name);
  if (!result) return null;
  const { db, profile } = result;
  const [entries, lists] = await Promise.all([
    loadEntries(db, profile.id, true),
    db.from('lists').select('id,name,slug,description').eq('user_id', profile.id).eq('is_public', true).order('name'),
  ]);
  if (lists.error) throw new Error('Could not load public shelves.');
  return { ...result, entries, lists: lists.data };
}
