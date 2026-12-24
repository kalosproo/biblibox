'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { artwork, titleHref } from '@/lib/artwork';
import type { ArchiveItem } from './archive-grid';

export function JournalSpotlight({ items, preview }: { items: ArchiveItem[]; preview: boolean }) {
  const [index, setIndex] = useState(0);
  const current = items[index % items.length];
  const image = current && artwork(current.title.source, current.backdrop ?? current.title.poster_path, 'w1280');
  function step(direction: number) {
    setIndex(previous => (previous + direction + items.length) % items.length);
  }
  return <header className="journal-spotlight">
    {image && <Image key={image} src={image} fill preload={index === 0} sizes="(max-width: 800px) 100vw, (max-width: 1600px) 80vw, 1280px" alt="" className="spotlight-art" />}
    <div className="spotlight-content">
      <h1>Your watch journal</h1>
      <div aria-live="polite" aria-atomic="true">
        {current ? <>
          <h2>{current.title.name}</h2>
          <p>{[current.title.release_date?.slice(0, 4), current.genre, { movie: 'Movie', anime: 'Anime', series: 'Web series' }[current.title.media_type]].filter(Boolean).join(' · ')}</p>
        </> : <h2>{preview ? 'Explore the catalogue' : 'Start your collection'}</h2>}
      </div>
      <div className="spotlight-actions">
        {current && <Link className="button" href={titleHref(current.title)}>View title</Link>}
        <Link className="spotlight-log" href={preview ? '#log-title' : '/search'}>Log a title</Link>
      </div>
    </div>
    {items.length > 1 && <div className="spotlight-controls">
      <button type="button" onClick={() => step(-1)} aria-label="Previous featured title">←</button>
      <span>{index % items.length + 1} / {items.length}</span>
      <button type="button" onClick={() => step(1)} aria-label="Next featured title">→</button>
    </div>}
  </header>;
}
