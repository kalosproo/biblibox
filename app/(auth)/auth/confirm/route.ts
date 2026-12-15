import { NextResponse } from 'next/server';
import { z } from 'zod';
import { siteOrigin } from '@/lib/site';
import { serverClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const token = z.string().min(1).max(1024).safeParse(query.get('token_hash'));
  const type = z.enum(['email', 'signup', 'recovery']).safeParse(query.get('type'));
  const db = await serverClient();

  if (db && token.success && type.success) {
    const { error } = await db.auth.verifyOtp({ token_hash: token.data, type: type.data });
    if (!error) {
      const path = type.data === 'recovery' ? '/reset-password?mode=update' : '/onboarding';
      return NextResponse.redirect(new URL(path, siteOrigin()));
    }
  }
  return NextResponse.redirect(new URL('/login?notice=link', siteOrigin()));
}
