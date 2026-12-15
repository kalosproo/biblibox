import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { publicSupabaseConfig } from './config';
import type { Database } from './database.types';

export async function serverClient() {
  const config = publicSupabaseConfig();
  if (!config) return null;

  const jar = await cookies();
  return createServerClient<Database>(config.url, config.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (updates) => {
        try {
          for (const { name, value, options } of updates) jar.set(name, value, options);
        } catch {
          // The proxy refreshes cookies before rendering read-only Server Components.
        }
      },
    },
  });
}

export async function requireUser() {
  const db = await serverClient();
  if (!db) redirect('/login?notice=configuration');
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect('/login');
  return { db, userId };
}

export async function requireProfile() {
  const session = await requireUser();
  const { data, error } = await session.db.from('profiles').select('*').eq('id', session.userId).single();
  if (error) throw new Error('Could not load your profile.');
  if (!data.username) redirect('/onboarding');
  return { ...session, profile: data };
}
