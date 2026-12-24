'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { artwork, titleHref } from '@/lib/artwork';
import type { ArchiveItem } from './archive-grid';
import { JournalDepth } from './journal-depth';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';

export function JournalSpotlight({ items, preview }: { items: ArchiveItem[]; preview: boolean }) {
  const [index, setIndex] = useState(0);
  const current = items[index % items.length];
  const image = current && artwork(current.title.source, current.backdrop ?? current.title.poster_path, 'w1280');
  function step(direction: number) {
    setIndex(previous => (previous + direction + items.length) % items.length);
  }
  const stack = items.slice(0, 3).map((_, offset) => {
    const { title } = items[(index + offset) % items.length];
    return { key: titleHref(title), src: artwork(title.source, title.poster_path, 'w500') };
  });
  return <header className="journal-spotlight" data-has-art={!!stack[0]?.src}>
    {image && <Image key={image} src={image} fill preload={index === 0} sizes="(max-width: 800px) 100vw, (max-width: 1600px) 80vw, 1280px" alt="" className="spotlight-art" />}
    <div className="spotlight-content">
      <h1>Your watch journal</h1>
      <div aria-live="polite" aria-atomic="true">
        {current ? <div className="feature-caption" key={titleHref(current.title)}>
          <h2>{current.title.name}</h2>
          <p>{[current.title.release_date?.slice(0, 4), current.genre, { movie: 'Movie', anime: 'Anime', series: 'Web series' }[current.title.media_type]].filter(Boolean).join(' · ')}</p>
        </div> : <h2>{preview ? 'Explore the catalogue' : 'Start your collection'}</h2>}
      </div>
      <div className="spotlight-actions">
        <Link className="button" href={preview ? '#log-title' : '/search'}><Plus aria-hidden size={18} />Log a title</Link>
        {current && <Link className="spotlight-log" href={titleHref(current.title)}>View title<ArrowRight aria-hidden size={16} /></Link>}
      </div>
    </div>
    {stack[0]?.src && <JournalDepth className="feature-stack">
      {stack.map(({ key, src }, position) => src && <div className="feature-print" key={key} data-position={position}>
        <Image src={src} fill sizes="(max-width: 600px) 100px, 185px" alt="" />
      </div>)}
    </JournalDepth>}
    {items.length > 1 && <div className="spotlight-controls">
      <button type="button" onClick={() => step(-1)} aria-label="Previous featured title"><ArrowLeft size={18} /></button>
      <span>{String(index % items.length + 1).padStart(2,'0')} / {String(items.length).padStart(2,'0')}</span>
      <button type="button" onClick={() => step(1)} aria-label="Next featured title"><ArrowRight size={18} /></button>
    </div>}
  </header>;
}
