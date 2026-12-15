'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { allowed } from '@/lib/rate-limit';
import { siteOrigin } from '@/lib/site';
import { serverClient } from '@/lib/supabase/server';
import { credentials } from '@/lib/validation/profile';

export async function authenticate(form: FormData) {
  const mode = z.enum(['login', 'signup', 'google', 'recover', 'update', 'logout']).safeParse(form.get('mode'));
  if (!mode.success) redirect('/login?notice=invalid');
  const page = mode.data === 'signup' ? '/signup' : ['recover', 'update'].includes(mode.data) ? '/reset-password' : '/login';
  const fail = (notice: string) => redirect(`${page}?notice=${notice}${mode.data === 'update' ? '&mode=update' : ''}`);
  const db = await serverClient();
  if (!db) return fail('configuration');

  if (mode.data === 'logout') {
    await db.auth.signOut();
    redirect('/');
  }

  if (!(await allowed(db, 'auth'))) return fail('limited');
  const origin = siteOrigin();

  if (mode.data === 'google') {
    const { data, error } = await db.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${origin}/auth/callback` },
    });
    if (error || !data.url) return fail('failed');
    redirect(data.url);
  }

  if (mode.data === 'recover') {
    const email = z.email().trim().safeParse(form.get('email'));
    if (!email.success) return fail('invalid');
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
  if (mode.data === 'signup') {
    const { data, error } = await db.auth.signUp({ ...input.data, options: { emailRedirectTo: `${origin}/auth/confirm` } });
    if (error) return fail('failed');
    if (data.session) redirect('/onboarding');
    return fail('sent');
  }

  const { error } = await db.auth.signInWithPassword(input.data);
  if (error) return fail('failed');
  redirect('/onboarding');
}
