import 'server-only';
import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import type { serverClient } from './supabase/server';

export async function allowed(
  db: NonNullable<Awaited<ReturnType<typeof serverClient>>>,
  scope: 'auth' | 'write' | 'search' | 'report' | 'anilist',
  userId?: string,
) {
  const request = await headers();
  const address = request.get('x-vercel-forwarded-for') ?? request.get('x-real-ip') ?? 'local';
  const key = createHash('sha256').update(userId ?? address).digest('hex');
  const { data, error } = await db.rpc('consume_rate_limit', { p_scope: scope, p_key: key });
  return !error && data === true;
}
