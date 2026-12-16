import { ArchiveDashboard } from '@/components/archive-dashboard';
import { ArchiveShell } from '@/components/archive-shell';
import { sampleArchive } from '@/lib/sample-archive';

import { searchTitles } from '@/lib/providers';
import { allowed } from '@/lib/rate-limit';
import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';

export default async function LandingPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; type?: string | string[] }> }) {
  const client = await serverClient();
  if ((await client?.auth.getClaims())?.data?.claims.sub) redirect('/home');
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';
  const type = typeof params.type === 'string' && ['movie', 'anime', 'series'].includes(params.type) ? params.type : '';
  let feedback = '';
  let matches = query ? sampleArchive.filter(({ title }) => title.name.toLowerCase().includes(query.toLowerCase())) : sampleArchive;
  if (query.length >= 2 && process.env.TMDB_READ_ACCESS_TOKEN && client) {
    try {
      if (await allowed(client, 'search')) matches = (await searchTitles(query)).map(title => ({ title }));
      else feedback = 'Search limit reached. Try again in a minute.';
    } catch { feedback = 'Catalogue search is unavailable. Try again shortly.'; }
  } else if (query && !process.env.TMDB_READ_ACCESS_TOKEN) {
    feedback = 'Searching the starter catalogue. You can log any missing title by name in your journal.';
  }
  return <ArchiveShell preview type={type} query={query}>
    {feedback && <p className="feedback-panel" role={process.env.TMDB_READ_ACCESS_TOKEN ? "alert" : "status"}>{feedback}</p>}
    <ArchiveDashboard items={matches} query={query} preview type={type} />
  </ArchiveShell>;
}
