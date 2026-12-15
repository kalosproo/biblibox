'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { allowAuthAttempt } from '@/lib/auth-attempts';
import { verifiedGoogleEmail } from '@/lib/firebase/verified-email';
import { siteOrigin } from '@/lib/site';
import { serverClient } from '@/lib/supabase/server';
import { credentials } from '@/lib/validation/profile';
import { emailConfirmation } from '@/lib/validation/auth';

export async function authenticate(form: FormData) {
  const mode = z.enum(['login', 'signup', 'recover', 'update', 'logout']).safeParse(form.get('mode'));
  if (!mode.success) redirect('/login?notice=invalid');
  const page = mode.data === 'signup' ? '/signup' : ['recover', 'update'].includes(mode.data) ? '/reset-password' : '/login';
  const fail = (notice: string) => redirect(`${page}?notice=${notice}${mode.data === 'update' ? '&mode=update' : ''}`);
  const db = await serverClient();
  if (!db) return fail('configuration');

  if (mode.data === 'logout') {
    await db.auth.signOut();
    redirect('/');
  }

  if (!process.env.AUTH_RATE_LIMIT_SECRET || process.env.AUTH_RATE_LIMIT_SECRET.length < 32) return fail('configuration');
  if (!(await allowAuthAttempt(db, 'network'))) return fail('limited');
  const origin = siteOrigin();

  if (mode.data === 'recover') {
    const email = credentials.shape.email.safeParse(form.get('email'));
    if (!email.success) return fail('invalid');
    if (!(await allowAuthAttempt(db, 'account', email.data))) return fail('limited');
    await db.auth.resetPasswordForEmail(email.data, { redirectTo: `${origin}/reset-password?mode=update` });
    return fail('sent');
  }

  if (mode.data === 'update') {
    const { data } = await db.auth.getClaims();
    const password = credentials.shape.password.safeParse(form.get('password'));
    if (!data?.claims.sub || !password.success) return fail('invalid');
    const { error } = await db.auth.updateUser({ password: password.data });
    if (error) return fail('failed');
    redirect('/onboarding');
  }

  const input = credentials.safeParse({ email: form.get('email'), password: form.get('password') });
  if (!input.success) return fail('invalid');
  if (!(await allowAuthAttempt(db, 'account', input.data.email))) return fail('limited');
  if (mode.data === 'signup') {
    const { data, error } = await db.auth.signUp({ ...input.data, options: { emailRedirectTo: `${origin}/auth/confirm` } });
    if (error) return fail(error.status === 429 ? 'limited' : 'failed');
    if (data.session) {
      await db.auth.signOut({ scope: 'local' });
      return fail('configuration');
    }
    return fail('sent');
  }

  const { error } = await db.auth.signInWithPassword(input.data);
  if (error) return fail(error.code === 'email_not_confirmed' ? 'confirm-email' : error.status === 429 ? 'limited' : 'failed');
  redirect('/onboarding');
}

export async function startGoogleEmailSignIn(value: unknown): Promise<'sent' | 'limited' | 'configuration' | 'failed'> {
  const token = z.jwt().max(8192).safeParse(value);
  if (!token.success) return 'failed';
  const db = await serverClient();
  if (!db || !process.env.AUTH_RATE_LIMIT_SECRET || process.env.AUTH_RATE_LIMIT_SECRET.length < 32) return 'configuration';
  if (!(await allowAuthAttempt(db, 'network'))) return 'limited';

  let email: string;
  try {
    email = await verifiedGoogleEmail(token.data);
  } catch {
    return 'failed';
  }
  if (!(await allowAuthAttempt(db, 'account', email))) return 'limited';
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteOrigin()}/auth/confirm` },
  });
  return error ? (error.status === 429 ? 'limited' : 'failed') : 'sent';
}

export async function confirmEmail(form: FormData) {
  const token = emailConfirmation.safeParse({
    token_hash: form.get('token_hash'),
    type: form.get('type'),
  });
  if (!token.success) redirect('/login?notice=link');
  const db = await serverClient();
  if (!db) redirect('/login?notice=configuration');
  if (!(await allowAuthAttempt(db, 'confirm'))) redirect('/login?notice=limited');
  const { error } = await db.auth.verifyOtp(token.data);
  if (error) redirect(error.status === 429 ? '/login?notice=limited' : '/login?notice=link');
  redirect(token.data.type === 'recovery' ? '/reset-password?mode=update' : '/onboarding');
}
