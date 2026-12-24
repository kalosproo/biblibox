import { Library, CircleCheck, Bookmark, ArrowUpRight } from 'lucide-react';
import { SpinPick } from '@/components/spin-pick';
import { randomInt } from 'node:crypto';
import Link from 'next/link';
import { ArchiveDashboard } from '@/components/archive-dashboard';
import type { ArchiveItem } from '@/components/archive-grid';
import { Poster } from '@/components/poster';
import { PosterRail } from '@/components/poster-rail';
import { ProgressButton } from '@/components/entry-forms';
import { loadJournalIndex } from '@/lib/entries';
import { requireProfile } from '@/lib/supabase/server';

export const metadata = { title: 'Home', robots: { index: false } };

function archiveItem(entry: Awaited<ReturnType<typeof loadJournalIndex>>[number]): ArchiveItem {
  return {
    title: { ...entry.title, media_type: entry.type_override ?? entry.title.media_type },
    genre: entry.title.genres[0], status: entry.status, rating: entry.rating, favorite: entry.is_favorite,
    finishedOn: entry.finished_on, backdrop: entry.title.backdrop_path, episodesWatched: entry.episodes_watched, episodeCount: entry.title.episode_count,
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ type?: string | string[] }> }) {
  const { db, userId, profile } = await requireProfile();
  const entries = await loadJournalIndex(db, userId);
  const recent = [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const watching = entries.filter(entry => entry.status === 'watching');
  const planned = entries.filter(entry => entry.status === 'planned');
  const pick = planned.length ? planned[randomInt(planned.length)] : null;
  const { type } = await searchParams;
  const activeType = typeof type === 'string' && ['movie', 'anime', 'series'].includes(type) ? type : '';

  return <ArchiveDashboard name={profile.display_name ?? profile.username ?? undefined} items={recent.filter(entry => !activeType || (entry.type_override ?? entry.title.media_type) === activeType).slice(0, 6).map(archiveItem)}
    summary={<nav className="journal-summary" aria-label="Library summary">
      <Link href="/library"><Library aria-hidden /><strong>{entries.length}</strong><span>Titles</span><ArrowUpRight aria-hidden /></Link>
      <Link href="/library?status=completed"><CircleCheck aria-hidden /><strong>{entries.filter(entry => entry.status === "completed").length}</strong><span>Completed</span><ArrowUpRight aria-hidden /></Link>
      <Link href="/library?status=planned"><Bookmark aria-hidden /><strong>{planned.length}</strong><span>Watchlist</span><ArrowUpRight aria-hidden /></Link>
    </nav>}
    type={activeType}
    extra={<>
      {watching.length > 0 && <PosterRail heading="Episode log">{watching.slice(0, 8).map(entry => <div key={entry.id} className="entry-editor">
        <Poster title={entry.title} />
        {entry.title.source_kind !== 'movie' && <ProgressButton id={entry.id} />}
      </div>)}</PosterRail>}
      {pick && <SpinPick titles={planned.map(entry => entry.title)} initialIndex={planned.indexOf(pick)} />}
      {profile.is_public && !profile.is_hidden && <Link className="button secondary" href={`/u/${profile.username}`}>View and share your public profile</Link>}
    </>}
  />;
}
