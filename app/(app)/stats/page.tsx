import Link from 'next/link';
import { Stats } from '@/components/stats';
import { loadEntries } from '@/lib/entries';
import { collectionStats } from '@/lib/stats';
import { requireProfile } from '@/lib/supabase/server';

export const metadata = { title: 'Stats', robots: { index: false } };

export default async function StatsPage() {
  const { db, userId } = await requireProfile();
  const entries = await loadEntries(db, userId);
  return <section className="container-width page-stack"><h1>Stats</h1>
    {entries.length ? <Stats data={collectionStats(entries)} /> : <p>Add titles to your library to see your watch history.</p>}
    <Link href="/library">Back to library</Link>
  </section>;
}
