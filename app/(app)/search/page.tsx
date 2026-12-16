import type { Metadata } from 'next';
import { TitleSearch } from '@/components/title-search';
import { requireProfile } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireProfile();
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  return <section className="container-width page-stack catalog-room"><header className="catalog-cover"><h1>Search</h1><p>Find a movie, anime or series to log in your journal.</p></header><TitleSearch key={query} initialQuery={query} /></section>;
}
