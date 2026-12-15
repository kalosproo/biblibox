import { stringify } from 'csv-stringify/sync';
import { z } from 'zod';
import { loadEntries } from '@/lib/entries';
import { requireProfile } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const format = z.enum(['csv', 'json']).safeParse(new URL(request.url).searchParams.get('format'));
  if (!format.success) return new Response(null, { status: 400 });
  const { db, userId, profile } = await requireProfile();
  const [entries, lists, items] = await Promise.all([
    loadEntries(db, userId),
    db.from('lists').select('*').eq('user_id', userId).limit(1000),
    db.from('list_items').select('list_id,entry_id,position,list:lists!inner(user_id)').eq('list.user_id', userId).limit(1000),
  ]);
  if (lists.error || items.error) return new Response('Unable to export collection.', { status: 503 });

  const data = format.data === 'json'
    ? JSON.stringify({ profile, entries, lists: lists.data, list_items: items.data.map(({ list_id, entry_id, position }) => ({ list_id, entry_id, position })) }, null, 2)
    : stringify(entries.map(({ title, ...entry }) => ({
      title: title.name, year: title.release_date?.slice(0, 4) ?? '',
      source: title.source, source_kind: title.source_kind, external_id: title.external_id,
      status: entry.status, rating: entry.rating, review: entry.review,
      is_private: String(entry.is_private), has_spoilers: String(entry.has_spoilers), is_favorite: String(entry.is_favorite),
      episodes_watched: entry.episodes_watched, rewatch_count: entry.rewatch_count,
      started_on: entry.started_on, finished_on: entry.finished_on, type_override: entry.type_override,
    })), { header: true, escape_formulas: true, columns: [
      'title', 'year', 'source', 'source_kind', 'external_id', 'status', 'rating', 'review',
      'is_private', 'has_spoilers', 'is_favorite', 'episodes_watched', 'rewatch_count', 'started_on', 'finished_on', 'type_override',
    ] });
  return new Response(data, { headers: {
    'Content-Type': format.data === 'json' ? 'application/json' : 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="biblibox.${format.data}"`,
    'Cache-Control': 'private, no-store',
  } });
}
