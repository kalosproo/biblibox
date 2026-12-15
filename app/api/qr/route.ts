import QRCode from 'qrcode';
import { z } from 'zod';
import { getPublicProfile } from '@/lib/public-collection';
import { siteOrigin } from '@/lib/site';

const pathSchema = z.string().max(125).regex(new RegExp("^/(?:u/[a-z0-9_]{3,20}(?:/lists/[a-z0-9-]{1,80}|/stats)?|title/(?:movie|tv|anime)/[0-9]{1,10})$"));

export async function GET(request: Request) {
  const path = pathSchema.safeParse(new URL(request.url).searchParams.get('path'));
  if (!path.success) return new Response(null, { status: 400 });
  const [, prefix, name, section, slug] = path.data.split('/');
  if (prefix === 'u') {
    const result = await getPublicProfile(name);
    if (!result) return new Response(null, { status: 404 });
    if (section === 'lists') {
      const { data } = await result.db.from('lists').select('id').eq('user_id', result.profile.id).eq('slug', slug).eq('is_public', true).maybeSingle();
      if (!data) return new Response(null, { status: 404 });
    }
  }
  return new Response(await QRCode.toString(new URL(path.data, siteOrigin()).href, { type: 'svg', margin: 3, width: 256 }), {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' },
  });
}
