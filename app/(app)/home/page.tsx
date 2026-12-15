import { randomInt } from 'node:crypto';
import Link from 'next/link';
import { ArchiveDashboard } from '@/components/archive-dashboard';
import type { ArchiveItem } from '@/components/archive-grid';
import { Poster } from '@/components/poster';
import { PosterRail } from '@/components/poster-rail';
import { ProgressButton } from '@/components/entry-forms';
import { loadEntries, type FullEntry } from '@/lib/entries';
import { requireProfile } from '@/lib/supabase/server';

export const metadata = { title: 'Home', robots: { index: false } };

function archiveItem(entry: FullEntry): ArchiveItem {
  return {
    title: { ...entry.title, media_type: entry.type_override ?? entry.title.media_type },
    genre: entry.title.genres[0], status: entry.status, rating: entry.rating, favorite: entry.is_favorite,
    backdrop: entry.title.backdrop_path, episodesWatched: entry.episodes_watched, episodeCount: entry.title.episode_count,
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ type?: string | string[] }> }) {
  const { db, userId, profile } = await requireProfile();
  const entries = await loadEntries(db, userId);
  const recent = [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const watching = entries.filter(entry => entry.status === 'watching');
  const planned = entries.filter(entry => entry.status === 'planned');
  const pick = planned.length ? planned[randomInt(planned.length)] : null;
  const { type } = await searchParams;
  const activeType = typeof type === 'string' && ['movie', 'anime', 'series'].includes(type) ? type : '';

  return <ArchiveDashboard items={recent.map(archiveItem)} featured={watching.slice(0, 3).map(archiveItem)}
    profileName={profile.display_name ?? profile.username} type={activeType}
    extra={<>
      {watching.length > 0 && <PosterRail heading="Continue watching">{watching.map(entry => <div key={entry.id} className="entry-editor">
        <Poster title={entry.title} />
        {entry.title.source_kind !== 'movie' && <ProgressButton id={entry.id} />}
      </div>)}</PosterRail>}
      {pick && <PosterRail heading="Tonight’s pick"><Poster title={pick.title} /></PosterRail>}
      {profile.is_public && !profile.is_hidden && <Link className="button secondary" href={`/u/${profile.username}`}>View and share your public profile</Link>}
    </>}
  />;
}
