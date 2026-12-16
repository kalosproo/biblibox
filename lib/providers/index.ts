import 'server-only';
import { adminClient } from '@/lib/supabase/admin';
import type { TitleIdentity } from '@/lib/validation/title';
import type { MediaType } from '@/lib/supabase/database.types';
import { anilist } from './anilist';
import { sampleArchive } from '@/lib/sample-archive';
import { tmdb } from './tmdb';
import { extractPalette } from './palette';

function aniListEnabled() {
  return process.env.ANILIST_ENABLED === 'true';
}

export function expiration(leadDays = 0) {
  const cutoff = new Date();
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 6);
  cutoff.setUTCDate(cutoff.getUTCDate() + leadDays);
  return cutoff.toISOString();
}

export async function searchTitles(query: string, type?: MediaType) {
  const results = process.env.TMDB_READ_ACCESS_TOKEN ? await tmdb.search(query, type) : sampleArchive
    .map(item => item.title)
    .filter(title => (!type || type === title.media_type) && title.name.toLowerCase().includes(query.toLowerCase()));
  return aniListEnabled() ? [...results, ...await anilist.search(query, type)] : results;
}

export async function getOrCacheTitle(identity: TitleIdentity, force = false) {
  if (identity.source === 'anilist' && !aniListEnabled()) return null;
  const { source, source_kind, external_id } = identity;
  const db = adminClient();

  if (!force) {
    const { data, error } = await db.from('titles').select('*').eq('source', source)
      .eq('source_kind', source_kind).eq('external_id', external_id).gte('fetched_at', expiration()).maybeSingle();
    if (error) throw error;
    if (data) return data;
  }

  const provider = source === 'tmdb' ? tmdb : anilist;
  const sample = source === 'tmdb' && !process.env.TMDB_READ_ACCESS_TOKEN
    ? sampleArchive.find(item => item.title.source_kind === source_kind && item.title.external_id === external_id)
    : undefined;
  const details = sample ? {
    ...sample.title, genres: sample.genre ? [sample.genre] : [], backdrop_path: sample.backdrop ?? null,
    overview: null, original_language: null, original_name: null, episode_count: null, seasons: null, runtime_minutes: null,
  } : await provider.getDetails(source_kind, external_id);
  if (!details) return null;
  const palette = await extractPalette(details);
  const { data, error } = await db.from('titles').upsert({ ...details, palette, fetched_at: new Date().toISOString() }, {
    onConflict: 'source,source_kind,external_id',
  }).select('*').single();
  if (error) throw error;
  return data;
}
