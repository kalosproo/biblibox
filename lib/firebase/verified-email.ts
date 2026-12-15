import 'server-only';

import { importX509, jwtVerify, type JWTHeaderParameters } from 'jose';
import { z } from 'zod';
import { firebaseConfig } from './public-config';

const certificatesUrl = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cached: { until: number; values: Record<string, string> } | undefined;
let loading: Promise<NonNullable<typeof cached>> | undefined;

async function loadCertificates() {
  const response = await fetch(certificatesUrl, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Firebase verification keys are unavailable.');
  const values = z.record(z.string(), z.string()).parse(await response.json());
  const seconds = Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] ?? 0);
  return { until: Date.now() + seconds * 1000, values };
}

async function publicKey(header: JWTHeaderParameters) {
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid Firebase signing header.');
  if (!cached || Date.now() >= cached.until) {
    loading ??= loadCertificates().finally(() => { loading = undefined; });
    cached = await loading;
  }
  const certificate = Object.hasOwn(cached.values, header.kid) ? cached.values[header.kid] : null;
  if (!certificate) throw new Error('Unknown Firebase signing key.');
  return importX509(certificate, 'RS256');
}

const identity = z.object({
  email: z.email().trim().toLowerCase(),
  email_verified: z.literal(true),
  sub: z.string().min(1).max(128),
  auth_time: z.number().int().positive(),
  firebase: z.object({ sign_in_provider: z.literal('google.com') }),
});

export async function verifiedGoogleEmail(token: string) {
  const project = firebaseConfig.projectId;
  const { payload } = await jwtVerify(token, publicKey, {
    issuer: `https://securetoken.google.com/${project}`,
    audience: project,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'iat', 'sub', 'auth_time'],
    maxTokenAge: '5m',
  });
  const claims = identity.parse(payload);
  const age = Math.floor(Date.now() / 1000) - claims.auth_time;
  if (age < 0 || age > 300) throw new Error('Google sign-in must be recent.');
  return claims.email;
}
