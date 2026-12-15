import type { Metadata } from 'next';
import { TitleSearch } from '@/components/title-search';
import { requireProfile } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

export default async function Search() {
  await requireProfile();
  return <section className="container-width page-stack"><h1>Search</h1><TitleSearch /></section>;
}
