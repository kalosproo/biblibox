'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { BookOpen, CalendarCheck, Library, MonitorSmartphone, Plus, X } from 'lucide-react';

export function GuestGuide() {
  const ref = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="guide-launch" aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>
      <BookOpen size={18} aria-hidden /> How it works
    </button>
    <dialog className="guest-guide" ref={ref} aria-labelledby="guide-heading"
      onClick={event => { if (event.target === ref.current) ref.current.close(); }}>
      <section>
        <header><span className="chapter-label">Guest guide</span>
          <button type="button" aria-label="Close guide" onClick={() => ref.current?.close()}><X aria-hidden size={20}/></button>
        </header>
        <h2 id="guide-heading">Your first entry</h2>
        <ol>
          <li><CalendarCheck aria-hidden /><div><strong>Log what you finished</strong><p>Type a title, choose Movies, Anime or Web series, and set the date you finished it.</p></div></li>
          <li><Library aria-hidden /><div><strong>Find it again</strong><p>Choose Save as completed. Your entry appears in Watch history, where you can filter by category.</p></div></li>
          <li><MonitorSmartphone aria-hidden /><div><strong>Know where it’s saved</strong><p>Guest entries stay in this browser. Clearing site data removes them. They won’t automatically move to an account.</p></div></li>
        </ol>
        <a className="button" href="#log-title" onClick={() => ref.current?.close()}><Plus size={18} aria-hidden />Log a title</a>
        <p><Link href="/signup">Create an account</Link> for synced entries, ratings, shelves and insights.</p>
      </section>
    </dialog>
  </>;
}
