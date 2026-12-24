import { JournalSpotlight } from './journal-spotlight';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArchiveGrid, type ArchiveItem } from './archive-grid';
import { GuestJournal } from './guest-journal';

export function ArchiveDashboard({ items, preview = false, type = '', query, summary, extra }: {
  items: ArchiveItem[]; preview?: boolean; type?: string; query?: string; summary?: ReactNode; extra?: ReactNode;
}) {
  const base = preview ? '/' : '/home';
  return <div className="cinema-dashboard journal">
    <JournalSpotlight key={type + (query ?? '')} preview={preview} items={items.filter(item => !type || item.title.media_type === type).slice(0, 8)} />
    {summary}
    {preview && <GuestJournal query={query} />}
    <section className="journal-pane" aria-label="Title index">
      <nav className="journal-tabs" aria-label="Filter catalogue by category">
        {Object.entries({ '': 'All titles', movie: 'Movies', anime: 'Anime', series: 'Web series' }).map(([value, label]) => <Link key={label} aria-current={type === value ? 'page' : undefined} href={base + '?' + new URLSearchParams({ type: value, ...(query ? { q: query } : {}) }) + '#archive'}>{label}</Link>)}
      </nav>
      {!preview && <Link className="button secondary" href={type ? "/library?type=" + type : "/library"}>View full library</Link>}
      <ArchiveGrid key={type} items={items} preview={preview} initialType={type} />
    </section>
    {extra}
  </div>;
}
