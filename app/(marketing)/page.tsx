import { ArchiveDashboard } from '@/components/archive-dashboard';
import { ArchiveShell } from '@/components/archive-shell';
import { sampleArchive } from '@/lib/sample-archive';

export default async function LandingPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; type?: string | string[] }> }) {
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';
  const type = typeof params.type === 'string' && ['movie', 'anime', 'series'].includes(params.type) ? params.type : '';
  const matches = query ? sampleArchive.filter(({ title }) => title.name.toLowerCase().includes(query.toLowerCase())) : sampleArchive;
  return <ArchiveShell preview type={type} query={query}>
    <ArchiveDashboard items={matches} featured={[sampleArchive[0], sampleArchive[1], sampleArchive[3]]} total={sampleArchive.length} preview type={type} />
  </ArchiveShell>;
}
