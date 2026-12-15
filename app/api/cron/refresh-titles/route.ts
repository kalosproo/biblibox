import { createHash, timingSafeEqual } from 'node:crypto';
import { expiration, getOrCacheTitle } from '@/lib/providers';
import { adminClient } from '@/lib/supabase/admin';
import { titleIdentity } from '@/lib/validation/title';

export const maxDuration = 60;

function digest(value: string) {
  return createHash('sha256').update(value).digest();
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get('authorization') ?? '';
  if (!secret || !timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))) return new Response(null, { status: 401 });

  const db = adminClient();
  const cutoff = expiration();
  const { data, error } = await db.from('titles').select('id,source,source_kind,external_id').lt('fetched_at', cutoff)
    .order('fetched_at').limit(100);
  if (error) return Response.json({ error: 'Could not load expired titles.' }, { status: 503 });

  let errors = 0;
  for (let offset = 0; offset < data.length; offset += 20) {
    await Promise.all(data.slice(offset, offset + 20).map(async (title) => {
      try {
        const identity = titleIdentity.parse(title);
        const refreshed = await getOrCacheTitle(identity, true);
        if (!refreshed) {
          const deletion = await db.from('titles').delete().eq('id', title.id).lt('fetched_at', cutoff);
          if (deletion.error) throw deletion.error;
        }
      } catch {
        errors += 1;
      }
    }));
  }
  return Response.json({ checked: data.length, errors }, { status: errors ? 503 : 200 });
}
