import 'server-only';
import { z } from 'zod';
import type { MediaProvider, TitleSummary } from './types';

const item = z.object({
  id: z.number().int().positive(),
  adult: z.boolean().optional(),
  media_type: z.string().optional(),
  genre_ids: z.array(z.number()).optional(),
  genres: z.array(z.object({ id: z.number(), name: z.string() })).optional(),
  original_language: z.string().optional(),
  title: z.string().optional(), name: z.string().optional(),
  original_title: z.string().optional(), original_name: z.string().optional(),
  release_date: z.string().optional(), first_air_date: z.string().optional(),
  poster_path: z.string().nullable().optional(), backdrop_path: z.string().nullable().optional(),
  overview: z.string().optional(),
  runtime: z.number().nullable().optional(),
  episode_run_time: z.array(z.number()).optional(),
  number_of_episodes: z.number().optional(),
  seasons: z.array(z.object({ name: z.string(), season_number: z.number(), episode_count: z.number() })).optional(),
});

async function call(path: string) {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) throw new Error('TMDB is not configured.');
  return fetch(`https://api.themoviedb.org/3/${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(7000),
  });
}

function summary(value: z.infer<typeof item>, kind: 'movie' | 'tv'): TitleSummary {
  const genreIds = value.genre_ids ?? value.genres?.map((genre) => genre.id);
  const anime = value.original_language === 'ja' && genreIds?.includes(16);
  return {
    source: 'tmdb', source_kind: kind, external_id: value.id,
    media_type: anime ? 'anime' : kind === 'movie' ? 'movie' : 'series',
    name: value.title || value.name || value.original_title || value.original_name || 'Untitled',
    poster_path: value.poster_path ?? null,
    release_date: (kind === 'movie' ? value.release_date : value.first_air_date) || null,
  };
}

export const tmdb: MediaProvider = {
  async search(query, type) {
    const params = new URLSearchParams({ query, include_adult: 'false' });
    const response = await call(`search/multi?${params}`);
    if (!response.ok) throw new Error('TMDB search unavailable.');
    const { results } = z.object({ results: z.array(item) }).parse(await response.json());
    return results.flatMap((value) => {
      if (value.adult || (value.media_type !== 'movie' && value.media_type !== 'tv')) return [];
      const result = summary(value, value.media_type);
      return !type || type === result.media_type ? [result] : [];
    });
  },
  async getDetails(kind, id) {
    if (kind === 'anime') return null;
    const response = await call(`${kind}/${id}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('TMDB title unavailable.');
    const value = item.parse(await response.json());
    if (value.adult) return null;
    return {
      ...summary(value, kind),
      original_name: value.original_title ?? value.original_name ?? null,
      overview: value.overview ?? null,
      backdrop_path: value.backdrop_path ?? null,
      genres: value.genres?.map((genre) => genre.name) ?? [],
      runtime_minutes: value.runtime ?? value.episode_run_time?.[0] ?? null,
      episode_count: value.number_of_episodes ?? null,
      seasons: value.seasons ?? null,
    };
  },
};
