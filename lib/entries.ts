import type { Database } from './supabase/database.types';
import type { Title } from './providers/types';
import type { serverClient } from './supabase/server';

export type Entry = Database['public']['Tables']['entries']['Row'];
export type FullEntry = Entry & { title: Title };
export const statuses = ['planned', 'watching', 'completed', 'paused', 'dropped'] as const;
export const types = ['movie', 'series', 'anime'] as const;

export async function loadEntries(db: NonNullable<Awaited<ReturnType<typeof serverClient>>>, userId: string, publicOnly = false) {
  const result: FullEntry[] = [];
  const size = 200;
  for (let offset = 0; ; offset += size) {
    let query = db.from('entries').select('*,title:titles!inner(*)').eq('user_id', userId);
    if (publicOnly) query = query.eq('is_private', false);
    const { data, error } = await query.order('updated_at', { ascending: false }).order('id').range(offset, offset + size - 1);
    if (error) throw new Error('Could not load the collection.');
    result.push(...data);
    if (data.length < size) return result;
  }
}

/** Only the index fields used by Home and Library. Reviews and season data stay on the detail page. */
export async function loadJournalIndex(db: NonNullable<Awaited<ReturnType<typeof serverClient>>>, userId: string) {
  const page = (offset: number) => db.from('entries')
    .select('id,created_at,finished_on,status,rating,is_favorite,type_override,episodes_watched,title:titles!inner(name,source,source_kind,external_id,poster_path,backdrop_path,release_date,media_type,original_language,genres,episode_count)')
    .eq('user_id', userId).order('updated_at', { ascending: false }).order('id')
    .range(offset, offset + 199);
  const entries: NonNullable<Awaited<ReturnType<typeof page>>['data']> = [];
  for (;;) {
    const { data, error } = await page(entries.length);
    if (error) throw new Error('Could not load your library.');
    entries.push(...data);
    if (data.length < 200) return entries;
  }
}
