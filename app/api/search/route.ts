import { allowed } from '@/lib/rate-limit';
import { searchTitles } from '@/lib/providers';
import { serverClient } from '@/lib/supabase/server';
import { searchInput } from '@/lib/validation/title';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const input = searchInput.safeParse({ q: params.get('q'), type: params.get('type') || undefined });
  if (!input.success) return Response.json({ error: 'Enter at least two characters.' }, { status: 400 });
  const db = await serverClient();
  if (!db) return Response.json({ error: 'Search needs to be configured.' }, { status: 503 });
  const { data } = await db.auth.getClaims();
  if (!(await allowed(db, 'search', data?.claims.sub))) {
    return Response.json({ error: 'Search limit reached. Try again in a minute.' }, { status: 429 });
  }
  try {
    return Response.json({ results: await searchTitles(input.data.q, input.data.type) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Search is temporarily unavailable.' }, { status: 503 });
  }
}
