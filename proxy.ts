import { createServerClient } from '@supabase/ssr';
import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { contentSecurityPolicy } from './lib/security';
import { publicSupabaseConfig } from './lib/supabase/config';
import type { Database } from './lib/supabase/database.types';

export async function proxy(request: NextRequest) {
  const config = publicSupabaseConfig();
  const nonce = randomBytes(16).toString('base64');
  const csp = contentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('Content-Security-Policy', csp);
  requestHeaders.set('x-nonce', nonce);
  function next() {
    const result = NextResponse.next({ request: { headers: requestHeaders } });
    result.headers.set('Content-Security-Policy', csp);
    if (!request.nextUrl.pathname.startsWith('/api/')) result.headers.set('Cache-Control', 'private, no-store');
    return result;
  }
  let response = next();
  if (!config) return response;

  const supabase = createServerClient<Database>(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (updates, headers) => {
        for (const { name, value } of updates) request.cookies.set(name, value);
        requestHeaders.set('cookie', request.headers.get('cookie') ?? '');
        response = next();
        for (const { name, value, options } of updates) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
        response.headers.set('Cache-Control', 'private, no-store');
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|webp|ico)$).*)'],
};
