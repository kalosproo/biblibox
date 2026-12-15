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
