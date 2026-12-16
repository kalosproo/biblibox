import Image from 'next/image';
import { artwork,titleHref } from '@/lib/artwork';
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
      <div className="journal-intro"><h1>Your watch journal</h1>
      <p>Keep a dated record of the movies, anime and web series you finish.</p>
      {!preview && <Link className="button" href="/search">Log a title</Link>}
      </div>
      <div className="journal-covers">{items.filter(item=>item.title.poster_path).slice(0,3).map(({title})=>{
        const src=artwork(title.source,title.poster_path,'w342');
        return src && <Link key={titleHref(title)} href={titleHref(title)} aria-label={'View '+title.name}><Image src={src} width={92} height={138} sizes="(max-width:650px) 52px, 92px" alt=""/></Link>;
      })}</div>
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
