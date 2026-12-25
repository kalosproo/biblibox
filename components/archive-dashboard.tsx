import { MovieBoard } from './movie-board';
import { JournalSpotlight } from './journal-spotlight';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArchiveGrid, type ArchiveItem } from './archive-grid';
import { GuestJournal } from './guest-journal';

export function ArchiveDashboard({ items, preview = false, type = '', query, name, summary, extra }: {
  items: ArchiveItem[]; preview?: boolean; type?: string; query?: string; name?: string; summary?: ReactNode; extra?: ReactNode;
}) {
  const base = preview ? '/' : '/home';
  return <div className="cinema-dashboard journal">
    {!query && !type && <MovieBoard />}
    <JournalSpotlight name={name} key={type + (query ?? '')} preview={preview} items={items.filter(item => !type || item.title.media_type === type).slice(0, 8)} />
    {summary}
    {preview && <GuestJournal key={query} query={query} />}
    <section id="archive" className="journal-pane" aria-label="Title index">
      <header className="archive-section-heading">
        <h2>{preview ? query ? "Search results" : "Sample catalogue" : "Recently added"}</h2>
        {!preview && <Link href={type ? "/library?type=" + type : "/library"}>View full library <span aria-hidden="true">→</span></Link>}
      </header>
      <nav className="journal-tabs" aria-label="Filter catalogue by category">
        {Object.entries({ '': 'All titles', movie: 'Movies', anime: 'Anime', series: 'Web series' }).map(([value, label]) => <Link key={label} aria-current={type === value ? 'page' : undefined} href={base + '?' + new URLSearchParams({ type: value, ...(query ? { q: query } : {}) }) + '#archive'}>{label}</Link>)}
      </nav>
      <ArchiveGrid key={type} items={items} preview={preview} initialType={type} />
    </section>
    {extra}
  </div>;
}
