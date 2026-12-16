import { ArchiveDashboard } from '@/components/archive-dashboard';
import { ArchiveShell } from '@/components/archive-shell';
import { sampleArchive } from '@/lib/sample-archive';

import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';

export default async function LandingPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; type?: string | string[] }> }) {
  const client = await serverClient();
  if ((await client?.auth.getClaims())?.data?.claims.sub) redirect('/home');
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';
  const type = typeof params.type === 'string' && ['movie', 'anime', 'series'].includes(params.type) ? params.type : '';
  const matches = query ? sampleArchive.filter(({ title }) => title.name.toLowerCase().includes(query.toLowerCase())) : sampleArchive;
  return <ArchiveShell preview type={type} query={query}>
    <ArchiveDashboard items={matches} query={query} preview type={type} />
  </ArchiveShell>;
}
