import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArchiveGrid, type ArchiveItem } from './archive-grid';
import { GuestJournal } from './guest-journal';

export function ArchiveDashboard({ items, preview = false, type = '', query, extra }: {
  items: ArchiveItem[]; preview?: boolean; type?: string; query?: string; extra?: ReactNode;
}) {
  const base = preview ? '/' : '/home';
  return <div className="cinema-dashboard journal">
    <header className="journal-head">
      <h1>Your watch journal</h1>
      <p>Keep a dated record of the movies, anime and web series you finish.</p>
      {!preview && <Link className="button" href="/search">Log a title</Link>}
    </header>
    {preview && <GuestJournal query={query} />}
    <section className="journal-pane" aria-label="Title index">
      <nav className="journal-tabs" aria-label="Filter catalogue by category">
        {Object.entries({ '': 'All titles', movie: 'Movies', anime: 'Anime', series: 'Web series' }).map(([value, label]) => <Link key={label} aria-current={type === value ? 'page' : undefined} href={base + '?' + new URLSearchParams({ type: value, ...(query ? { q: query } : {}) }) + '#archive'}>{label}</Link>)}
      </nav>
      <ArchiveGrid key={type} items={items} preview={preview} initialType={type} />
    </section>
    {extra}
  </div>;
}
