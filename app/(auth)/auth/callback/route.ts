import { NextResponse } from 'next/server';
import { z } from 'zod';
import { siteOrigin } from '@/lib/site';
import { serverClient } from '@/lib/supabase/server';
import { redirectPath } from '@/lib/validation/profile';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const code = z.string().min(1).max(1024).safeParse(query.get('code'));
  const db = await serverClient();
  if (db && code.success) {
    const { error } = await db.auth.exchangeCodeForSession(code.data);
    if (!error) {
      const target = redirectPath(query.get('next'));
      return NextResponse.redirect(new URL(target === '/home' ? '/onboarding' : target, siteOrigin()));
    }
  }
  return NextResponse.redirect(new URL('/login?notice=link', siteOrigin()));
}
