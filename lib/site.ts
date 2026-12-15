export function siteOrigin() {
  const hostname = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return new URL(process.env.NEXT_PUBLIC_SITE_URL || (hostname ? `https://${hostname}` : 'http://localhost:3000')).origin;
}
