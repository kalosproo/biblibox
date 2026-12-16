import { stringify } from 'csv-stringify/sync';
import { z } from 'zod';
import { requireProfile } from '@/lib/supabase/server';

async function readAll<T>(page: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const size = 200;
  const rows: T[] = [];
  for (let start = 0; ; start += size) {
    const { data, error } = await page(start, start + size - 1);
    if (error || !data) throw new Error('Could not load your export.');
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

export async function GET(request: Request) {
  const format = z.enum(['csv', 'json']).safeParse(new URL(request.url).searchParams.get('format'));
  if (!format.success) return new Response(null, { status: 400 });
  const { db, userId, profile } = await requireProfile();
  const result = await Promise.all([
    readAll((start, end) => db.from('entries').select('*,title:titles(*)').eq('user_id', userId).order('id').range(start, end)),
    readAll((start, end) => db.from('lists').select('*').eq('user_id', userId).order('id').range(start, end)),
    readAll((start, end) => db.from('list_items').select('list_id,entry_id,position,list:lists!inner(user_id)')
      .eq('list.user_id', userId).order('list_id').order('entry_id').range(start, end)),
    readAll((start,end)=>db.from('journal_notes').select('entry_id,body').order('entry_id').range(start,end)),
    readAll((start,end)=>db.from('monthly_goals').select('month,target').eq('user_id',userId).order('month').range(start,end)),
  ]).catch(() => null);
  if (!result) return new Response('Unable to export collection.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const [entries, lists, items, notes, goals] = result;

  const data = format.data === 'json'
    ? JSON.stringify({ profile, entries, lists, notes, goals, list_items: items.map(({ list_id, entry_id, position }) => ({ list_id, entry_id, position })) }, null, 2)
    : stringify(entries.map(({ title, ...entry }) => ({
      title: title?.name ?? '', year: title?.release_date?.slice(0, 4) ?? '',
      source: title?.source ?? '', source_kind: title?.source_kind ?? '', external_id: title?.external_id ?? '',
      title_id: entry.title_id,
      status: entry.status, rating: entry.rating, review: entry.review,
      is_private: String(entry.is_private), has_spoilers: String(entry.has_spoilers), is_favorite: String(entry.is_favorite),
      episodes_watched: entry.episodes_watched, rewatch_count: entry.rewatch_count,
      started_on: entry.started_on, finished_on: entry.finished_on, type_override: entry.type_override,
    })), { header: true, escape_formulas: true, columns: [
      'title', 'year', 'source', 'source_kind', 'external_id', 'title_id', 'status', 'rating', 'review',
      'is_private', 'has_spoilers', 'is_favorite', 'episodes_watched', 'rewatch_count', 'started_on', 'finished_on', 'type_override',
    ] });
  return new Response(data, { headers: {
    'Content-Type': format.data === 'json' ? 'application/json' : 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="biblibox.${format.data}"`,
    'Cache-Control': 'private, no-store',
  } });
}
