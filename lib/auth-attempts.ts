import 'server-only';

import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { headers } from 'next/headers';
import type { serverClient } from './supabase/server';

export async function allowAuthAttempt(
  db: NonNullable<Awaited<ReturnType<typeof serverClient>>>,
  scope: 'network' | 'account' | 'confirm',
  account?: string,
) {
  const secret = process.env.AUTH_RATE_LIMIT_SECRET;
  if (!secret || secret.length < 32) return false;

  // Only trust the header that Vercel overwrites at its public edge.
  const candidate = process.env.VERCEL === '1' ? (await headers()).get('x-vercel-forwarded-for')?.trim() : null;
  const address = candidate && isIP(candidate) ? candidate : 'shared';
  const identity = scope === 'account' && account ? account.trim().toLowerCase() : address;
  const key = createHmac('sha256', secret).update(`${scope}:${identity}`).digest('hex');
  const { data, error } = await db.rpc('consume_auth_attempt', { p_scope: scope, p_key: key });
  return !error && data === true;
}
