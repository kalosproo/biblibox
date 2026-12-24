'use client';

import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { artwork, titleHref } from '@/lib/artwork';
import type { TitleSummary } from '@/lib/providers/types';
import { ArchiveIcon } from './archive-shell';

export type ArchiveItem = {
  title: TitleSummary;
  finishedOn?: string | null;
  genre?: string;
  status?: string;
  rating?: number | null;
  favorite?: boolean;
  backdrop?: string | null;
  episodesWatched?: number;
  episodeCount?: number | null;
};

const statuses = [
  ['all', 'All'], ['completed', 'Completed'], ['watching', 'Watching'],
  ['planned', 'Watchlist'], ['favorite', 'Favorites'],
] as const;
const labels: Record<string, string> = { planned: 'Watchlist', watching: 'Watching', completed: 'Completed', paused: 'Paused', dropped: 'Dropped' };

export function ArchiveGrid({ items, preview, initialType }: { items: ArchiveItem[]; preview: boolean; initialType: string }) {
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('recent');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [genre, setGenre] = useState('');
  const [expanded, setExpanded] = useState(false);
  const selections = [genre, filter !== 'all', sort !== 'recent'].filter(Boolean).length;
  const genres = [...new Set(items.filter(item => !initialType || item.title.media_type === initialType).flatMap(item => item.genre ? [item.genre] : []))].sort();
  const visible = items.filter(item => (!genre || genre === item.genre) && (!initialType || item.title.media_type === initialType) && (filter === 'all' || (filter === 'favorite' ? item.favorite : item.status === filter)));
  if (sort === 'name') visible.sort((a, b) => a.title.name.localeCompare(b.title.name));
  if (sort === 'year') visible.sort((a, b) => (b.title.release_date || '').localeCompare(a.title.release_date || ''));
  if (sort === 'rating') visible.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  return <section className="archive-collection" aria-label={preview ? 'Sample shelf' : 'Your collection'}>
    <div className="archive-controls" data-expanded={expanded}>
      <div className="archive-filters">
        <button type="button" className="filter-disclosure" aria-expanded={expanded}
          onClick={() => setExpanded(open => !open)}>
          <SlidersHorizontal size={16} aria-hidden />
          Filter &amp; sort{selections > 0 ? ' (' + selections + ')' : ''}
        </button>
        <div className="archive-view-switch" aria-label="Collection layout">
          <button type="button" aria-label="Poster grid" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><ArchiveIcon name="grid" /></button>
          <button type="button" aria-label="Compact list" aria-pressed={view === 'list'} onClick={() => setView('list')}><ArchiveIcon name="list" /></button>
        </div>
        {genres.length > 1 && <select aria-label="Filter by genre" value={genre} onChange={event => setGenre(event.target.value)}><option value="">All genres</option>{genres.map(name => <option key={name}>{name}</option>)}</select>}
        <select aria-label="Sort titles" value={sort} onChange={event => setSort(event.target.value)}>
          <option value="recent">{preview ? 'Catalogue order' : 'Recently added'}</option><option value="name">Title</option>
          <option value="year">Release year</option>{!preview && <option value="rating">Rating</option>}
        </select>
      </div>
      {!preview && <div className="archive-filters archive-status-filters" aria-label="Filter titles">
        {statuses.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
      </div>}
    </div>
    {visible.length ? <div className={`archive-titles archive-titles--${view}`}>
      {visible.map(({ title, backdrop, genre, status, rating, finishedOn }) => {
        const poster = artwork(title.source, title.poster_path ?? backdrop ?? null, 'w500');
        return <Link key={titleHref(title)} href={titleHref(title)} className="archive-poster">
          <div className="cinema-cover">
            {poster && <Image src={poster} alt="" fill sizes={view === 'list' ? '96px' : '(max-width: 580px) 44vw, (max-width: 980px) 22vw, 210px'} />}
            {status && <span className={`archive-status archive-status--${status}`}>{labels[status] ?? status}</span>}
          </div>
          <div className="archive-poster-meta">
            <strong>{title.name}</strong>{status && view === 'list' && <small>{labels[status] ?? status}</small>}{finishedOn && <small>Finished <time dateTime={finishedOn}>{new Date(finishedOn + 'T00:00:00Z').toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time></small>}
            <small>{rating != null && <><span className="archive-rating">★ {rating}</span> · </>}{[title.media_type, title.release_date?.slice(0, 4) || genre].filter(Boolean).join(' · ')}</small>
          </div>
        </Link>;
      })}
    </div> : <div className="archive-empty">{preview ? 'No sample titles match this search.' : 'No titles match this filter.'}{!preview && <Link href="/search">Find a title</Link>}</div>}
  </section>;
}
