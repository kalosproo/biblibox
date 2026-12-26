import { firebaseConfig } from './firebase/public-config';

export function contentSecurityPolicy(nonce: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origin = supabaseUrl ? new URL(supabaseUrl).origin : '';
  const dev = process.env.NODE_ENV === 'development';
  const firebaseHost = `https://${firebaseConfig.authDomain}`;
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `img-src 'self' data: blob: https://upload.wikimedia.org https://image.tmdb.org https://s4.anilist.co ${origin}`.trim(),
    `connect-src 'self' ${origin} ${firebaseHost} https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com`,
    `frame-src 'self' ${firebaseHost} https://www.google.com https://embed.vidrift.net`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
