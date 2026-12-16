import 'server-only';
import type { GenerateLinkParams } from '@supabase/supabase-js';
import { adminClient } from '@/lib/supabase/admin';
import { siteOrigin } from '@/lib/site';
import { firebaseConfig } from './public-config';

// Supabase owns the single-use session token. Firebase delivers the confirmation
// URL to the mailbox. Neither link nor token is returned to the requesting client.
export async function sendAccountLink(params: GenerateLinkParams): Promise<'sent' | 'limited' | 'configuration' | 'failed'> {
  if (!firebaseConfig.apiKey) return 'configuration';
  const { data, error } = await adminClient().auth.admin.generateLink(params);
  if (error) {
    if (error.status === 429) return 'limited';
    // Keep recovery and signup responses independent of account existence.
    if (error.code === 'user_not_found' || error.code === 'email_exists') return 'sent';
    return 'failed';
  }
  const confirm = new URL('/auth/confirm', siteOrigin());
  confirm.searchParams.set('token_hash', data.properties.hashed_token);
  confirm.searchParams.set('type', data.properties.verification_type);
  try {
    const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + firebaseConfig.apiKey, {
      method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'EMAIL_SIGNIN', email: params.email, continueUrl: confirm.href, canHandleCodeInApp: true }),
      signal: AbortSignal.timeout(12000),
    });
    if (response.ok) return 'sent';
    return response.status === 429 ? 'limited' : 'failed';
  } catch {
    return 'failed';
  }
}
