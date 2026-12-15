import type { TitleSummary } from './providers/types';

export function artwork(source: string, path: string | null, size: 'w342' | 'w500' | 'w1280' = 'w342') {
  if (!path) return undefined;
  if (source === 'tmdb' && path.startsWith('/') && /^[a-zA-Z0-9_.-]+$/.test(path.slice(1))) return `https://image.tmdb.org/t/p/${size}${path}`;
  if (source === 'anilist' && path.startsWith('https://s4.anilist.co/file/anilistcdn/')) return path;
  return undefined;
}

export function titleHref(title: Pick<TitleSummary, 'source_kind' | 'external_id'>) {
  return `/title/${title.source_kind}/${title.external_id}`;
}
