import 'server-only';
import { z } from 'zod';
import { allowed } from '@/lib/rate-limit';
import { serverClient } from '@/lib/supabase/server';
import type { MediaProvider, TitleDetails } from './types';

const fields = 'id isAdult title { english romaji native } description(asHtml: false) coverImage { large } bannerImage startDate { year month day } genres duration episodes';
const media = z.object({
  id: z.number().int(), isAdult: z.literal(false),
  title: z.object({ english: z.string().nullable(), romaji: z.string().nullable(), native: z.string().nullable() }),
  description: z.string().nullable(),
  coverImage: z.object({ large: z.string().nullable() }).nullable(),
  bannerImage: z.string().nullable(),
  startDate: z.object({ year: z.number().nullable(), month: z.number().nullable(), day: z.number().nullable() }),
  genres: z.array(z.string()), duration: z.number().nullable(), episodes: z.number().nullable(),
});

let retryAt = 0;

async function graphql(query: string, variables: Record<string, string | number>) {
  if (retryAt > Date.now()) throw new Error('AniList is rate limited.');
  const db = await serverClient();
  if (!db || !(await allowed(db, 'anilist', 'anilist'))) throw new Error('AniList is rate limited.');
  const response = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
    signal: AbortSignal.timeout(7000),
  });
  if (response.status === 429) {
    retryAt = Date.now() + (Number(response.headers.get('Retry-After')) || 60) * 1000;
  }
  if (!response.ok) throw new Error('AniList is unavailable.');
  return response.json();
}

function map(value: z.infer<typeof media>): TitleDetails {
  const { year, month, day } = value.startDate;
  return {
    source: 'anilist', source_kind: 'anime', external_id: value.id, media_type: 'anime',
    name: value.title.english || value.title.romaji || value.title.native || 'Untitled',
    original_language: null, original_name: value.title.native, overview: value.description,
    poster_path: value.coverImage?.large ?? null, backdrop_path: value.bannerImage,
    release_date: year && month && day ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null,
    genres: value.genres, runtime_minutes: value.duration, episode_count: value.episodes, seasons: null,
  };
}

export const anilist: MediaProvider = {
  async search(query, type) {
    if (type && type !== 'anime') return [];
    const response = await graphql(`query ($search: String!) { Page(perPage: 12) { media(search: $search, type: ANIME, isAdult: false) { ${fields} } } }`, { search: query });
    const { data } = z.object({ data: z.object({ Page: z.object({ media: z.array(media) }) }) }).parse(response);
    return data.Page.media.map(map);
  },
  async getDetails(kind, id) {
    if (kind !== 'anime') return null;
    const response = await graphql(`query ($id: Int!) { Media(id: $id, type: ANIME, isAdult: false) { ${fields} } }`, { id });
    const parsed = z.object({ data: z.object({ Media: media.nullable() }) }).safeParse(response);
    return parsed.success && parsed.data.data.Media ? map(parsed.data.data.Media) : null;
  },
};
