import { discoverTitles } from '@/lib/providers/tmdb';
import { Poster } from '@/components/poster';
import { PosterRail } from '@/components/poster-rail';
import type { Metadata } from 'next';
import { TitleSearch } from '@/components/title-search';
import { requireProfile } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireProfile();
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const trending = await discoverTitles().catch(() => []);
  return <section className="container-width page-stack catalog-room"><header className="catalog-cover"><h1>Search</h1><p>Find a movie, anime or series to log in your journal.</p></header><TitleSearch key={query} initialQuery={query} />{!query && <PosterRail heading="Trending this week">{trending.slice(0,10).map(title => <Poster key={title.source_kind + title.external_id} title={title} />)}</PosterRail>}</section>;
}
