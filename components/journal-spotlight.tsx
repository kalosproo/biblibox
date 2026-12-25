'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Library, BookMarked, Film } from 'lucide-react';
import { artwork, titleHref } from '@/lib/artwork';
import type { ArchiveItem } from './archive-grid';
import { GuestGuide } from './guest-guide';
import { Projector } from './projector';

export function JournalSpotlight({ items, preview, name }: { items: ArchiveItem[]; preview: boolean; name?: string }) {
  const [index, setIndex] = useState(0);
  const current = items[index];
  const [failedStill, setFailedStill] = useState<string>();
  const backdrop = current && artwork(current.title.source, current.backdrop ?? null, 'w1280');
  const poster = current && artwork(current.title.source, current.title.poster_path, 'w342');
  function step(direction: number) {
    setIndex(previous => (previous + direction + items.length) % items.length);
  }
  return <header id="journal" className="journal-spotlight">
    {backdrop && backdrop !== failedStill ? <Image onError={() => setFailedStill(backdrop)} key={backdrop} className="journal-still" src={backdrop} alt="" fill sizes="(max-width: 1440px) 95vw, 1320px" loading="eager" /> : <Projector frame={index} />}
    <div className="journal-intro">
      <p className="chapter-label"><BookMarked size={15} aria-hidden />{preview ? 'Personal movie library' : 'Welcome back' + (name ? ', ' + name : '')}</p>
      <h1>Your watch <em>journal</em><span aria-hidden>.</span></h1>
      <p>{preview ? 'Log movies, series and anime as you finish them. No account needed.' :
        'Track what you finish and choose what comes next.'}</p>
      <div className="hero-actions">
        <Link className="button" href={preview ? '#log-title' : '/search'}><Plus aria-hidden size={19} />Log a title</Link>
        {preview ? <GuestGuide /> : <Link className="guide-launch" href="/library"><Library size={17} aria-hidden />My library</Link>}
      </div>
    </div>
    {current && <div className="memory-ticket">
      <div className="feature-caption" key={titleHref(current.title)}>
        <Link href={titleHref(current.title)} className="ticket-poster" aria-label="View title">
          {poster ? <Image src={poster} alt="" fill sizes="48px" /> : <Film size={20} aria-hidden />}
        </Link>
        <div aria-live="polite" aria-atomic="true">
          <small>{preview ? 'Library pick' : 'In your library'}</small>
          <h2><Link href={titleHref(current.title)}>{current.title.name}</Link></h2>
          <p>{[current.title.release_date?.slice(0,4),current.genre,{movie:'Movie',anime:'Anime',series:'Web series'}[current.title.media_type]].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      {items.length > 1 && <div className="ticket-controls">
        <button type="button" onClick={() => step(-1)} aria-label="Previous featured title"><ArrowLeft size={17} /></button>
        <button type="button" onClick={() => step(1)} aria-label="Next featured title"><ArrowRight size={17} /></button>
      </div>}
    </div>}
  </header>;
}
