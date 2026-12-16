'use client';

import { ThemeSwitch } from './theme-switch';
import Link from 'next/link';
import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { brand } from '@/lib/brand';

const icons = {
  home: 'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
  library: 'm3 7 9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',
  movie: 'M3 5h18v14H3z M7 5v14 M17 5v14 M3 10h4 M17 10h4 M3 15h4 M17 15h4',
  anime: 'M5 12 4 5l5 2h6l5-2-1 7a7 7 0 0 1-14 0z M9 12h.01 M15 12h.01',
  series: 'M3 8h18v12H3z M8 3l4 5 4-5',
  saved: 'M6 3h12v18l-6-4-6 4z',
  heart: 'M12 20 4 12a4.5 4.5 0 0 1 8-4 4.5 4.5 0 0 1 8 4z',
  stats: 'M4 20h16 M7 16V9 M12 16V4 M17 16v-5',
  settings: 'M4 7h16 M4 12h16 M4 17h16 M8 5v4 M15 10v4 M11 15v4',
  search: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M15 15l5 5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  play: 'm8 4 13 8-13 8z',
  grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  list: 'M4 6h16 M4 12h16 M4 18h16',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M8 12l3 3 5-6',
  add: 'M12 4v16 M4 12h16',
  clapper: 'M3 10h18v10H3z M3 10l-1-5 18-3 1 5-18 3 M6 5l4 4 M12 4l4 4',
} as const;

export function ArchiveIcon({ name }: { name: keyof typeof icons }) {
  return <svg className="archive-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}

export function ArchiveShell({ children, preview = false, type = '', query = '', profileName }: {
  children: ReactNode; preview?: boolean; type?: string; query?: string; profileName?: string | null;
}) {
  const more = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        field.current?.focus();
      }
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);
  const sidebar = [
    ['Home', preview ? '/' : '/home', 'home'],
    ['Library', '/library', 'library'],
    ['Log a title', preview ? '/#log-title' : '/search', 'add'],
    ['Insights', '/insights', 'stats'],
    ['Favorites', preview ? '/login' : '/library?favorite=1', 'heart'],
    ['Watchlist', preview ? '/login' : '/library?status=planned', 'clock'],
    ['Completed', preview ? '/login' : '/library?status=completed', 'check'],
    ...(!preview ? [['Discover','/discover','search'], ['Shelves', '/lists', 'library'], ['Settings', '/settings', 'settings']] as const : []),
  ] as const;

  return <div className="archive-shell">
    <aside className="archive-sidebar">
      <Link className="archive-brand" href="/"><span className="archive-mark"><ArchiveIcon name="library" /></span><span>{brand.toLowerCase()}<b aria-hidden="true">.</b></span></Link>
      <nav aria-label="Watch archive">
        {sidebar.map(([name, href, icon], index) => <Link key={name} href={href}
          className={`archive-nav-link${index === 4 ? ' nav-separator' : ''}`}
          aria-current={index < 4 && href === pathname ? 'page' : undefined}>
          <ArchiveIcon name={icon} /><span>{name}</span>
        </Link>)}
      </nav>
    </aside>
    <nav className="journal-dock" aria-label="Primary navigation">
      {sidebar.slice(0,4).map(([name,href,icon])=><Link key={name} href={href} aria-current={pathname===href?'page':undefined}><ArchiveIcon name={icon}/><span>{name}</span></Link>)}
      <button type="button" aria-haspopup="dialog" onClick={()=>more.current?.showModal()}><ArchiveIcon name="list"/><span>More</span></button>
    </nav>
    <dialog ref={more} className="journal-menu" aria-label="More destinations">
      <div className="form-links"><h2>More</h2><button type="button" className="button secondary" onClick={()=>more.current?.close()}>Close</button></div>
      {sidebar.slice(4).map(([name,href,icon])=><Link key={name} href={href} onClick={()=>more.current?.close()}><ArchiveIcon name={icon}/>{name}</Link>)}
    </dialog>
    <div className="archive-workspace">
      <header className="archive-toolbar">
        <form action={preview ? '/' : '/library'} role="search" className="archive-search">
          <ArchiveIcon name="search" />
          <input ref={field} type="search" name="q" maxLength={100} placeholder="Search movies, anime, series…" aria-label="Search movies, anime and series" defaultValue={query} />
          {preview && type && <input type="hidden" name="type" value={type} />}
          <button type="submit" aria-label="Search"><kbd>Ctrl K</kbd><span>Search</span></button>
        </form>
        <div className="cinema-account-actions">
          <ThemeSwitch />
          {preview ? <Link className="archive-account" href="/login">Sign in</Link> : <Link className="archive-account" href="/settings"><span className="archive-avatar">{profileName?.trim().charAt(0).toUpperCase() || 'B'}</span>{profileName || 'Account'}</Link>}
        </div>
      </header>
      {children}
    </div>
  </div>;
}
