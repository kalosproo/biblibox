'use client';

import { PanelsTopLeft, LibraryBig, Film, Sparkles, Tv, Bookmark, Heart, ChartNoAxesCombined, Settings, Search, Clock, Play, Grid2X2, List, CircleCheck, Plus, Clapperboard } from 'lucide-react';
import { SearchPalette } from './search-palette';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Wordmark } from './wordmark';
import { ArrowUpRight, ChevronRight, Compass, Ellipsis, UserRound, X, ChevronDown } from 'lucide-react';

const icons = { home: PanelsTopLeft, library: LibraryBig, movie: Film, anime: Sparkles, series: Tv, saved: Bookmark, heart: Heart, stats: ChartNoAxesCombined, settings: Settings, discover: Compass, search: Search, clock: Clock, play: Play, grid: Grid2X2, list: List, check: CircleCheck, add: Plus, clapper: Clapperboard };
export function ArchiveIcon({ name }: { name: keyof typeof icons }) {
  const Icon = icons[name];
  return <Icon className="archive-icon" strokeWidth={1.9} aria-hidden="true" />;
}
export function ArchiveShell({ children, preview = false, type = '', query = '', profileName }: {
  children: ReactNode; preview?: boolean; type?: string; query?: string; profileName?: string | null;
}) {
  const more = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const browse = (pathname==='/' || pathname==='/home') && !query && !type;
  const [recent,setRecent] = useState<string[]>([]);
  useEffect(()=>{
    if(!browse) return;
    try {
      const values = JSON.parse(localStorage.getItem('biblibox-searches') || '[]');
      if(Array.isArray(values)) {
        const terms = values.filter(v=>typeof v==='string').slice(0,6);
        const frame = requestAnimationFrame(()=>setRecent(terms));
        return ()=>cancelAnimationFrame(frame);
      }
    } catch {}
  },[browse]);
  function remember(values:string[]) {
    setRecent(values);
    try { localStorage.setItem('biblibox-searches',JSON.stringify(values)); } catch {}
  }
  const params = useSearchParams();
  const status = params.get("status");
  const active = pathname !== "/library" ? pathname : params.get("favorite") === "1" ? "/library?favorite=1" :
    status === "planned" || status === "completed" ? "/library?status=" + status : pathname;
  const [lights, setLights] = useState(true);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try { setLights(localStorage.getItem('biblibox-lights') !== 'off'); } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function toggleLights() {
    setLights(!lights);
    try { localStorage.setItem('biblibox-lights', lights ? 'off' : 'on'); } catch {}
  }
  const mobileSearch = useRef<HTMLDialogElement>(null);
  function openSearch() {
    mobileSearch.current?.showModal();
    mobileSearch.current?.querySelector('input')?.focus();
  }
  const term = query || (pathname === '/library' ? params.get('q') ?? '' : '');
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (preview && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, [preview]);

  const links = [
    ['Home', preview ? '/' : '/home', 'home'],
    ['Library', preview ? '/library#archive' : '/library', 'library'],
    ['Log a title', preview ? '/#log-title' : '/search', 'add'],
    ['Insights', '/insights', 'stats'],
  ] as const;
  const others = preview ? [
    ['Watch history', '/#history', 'clock'],
    ['Starter library', '/#archive', 'movie'],
    ['Create account', '/signup', 'add'],
    ['About Biblibox', '/about', 'library'],
  ] as const : [
    ['Favorites', '/library?favorite=1', 'heart'],
    ['Watchlist', '/library?status=planned', 'saved'],
    ['Completed', '/library?status=completed', 'check'],
    ['Discover', '/discover', 'discover'],
    ['Shelves', '/lists', 'library'],
    ['Wrapped', '/wrapped', 'movie'],
    ['Settings', '/settings', 'settings'],
  ] as const;

  function navigation(mobile: boolean) {
    return <nav className={mobile ? 'studio-dock' : 'studio-nav'} aria-label={mobile ? 'Primary navigation' : 'Watch archive'}>
      {links.map(([name,href,icon]) => <Link key={name} href={href} title={name} aria-label={name}
        aria-current={(active === href || (name === 'Library' && pathname === '/library')) ? 'page' : undefined}>
        <ArchiveIcon name={icon}/><span>{name}</span>
      </Link>)}
      <button type="button" aria-haspopup="dialog" aria-current={others.some(([,href]) => href===active) && pathname!=="/library" ? "page" : undefined} title="More" aria-label="More" onClick={() => more.current?.showModal()}>
        {mobile && <Ellipsis size={20} aria-hidden />}<span>More</span>{!mobile && <ChevronDown size={14} aria-hidden />}
      </button>
    </nav>;
  }
  function search() {
    return <form key={term} action={preview ? '/#archive' : browse ? '/search' : '/library'} role="search" className="studio-search"
      onSubmit={event => {
        const value=String(new FormData(event.currentTarget).get('q')).trim();
        if(browse && value.length>=2) remember([value,...recent.filter(v=>v!==value)].slice(0,6));
        mobileSearch.current?.close();
      }}>
      <input type="search" name="q" maxLength={100}
        placeholder={browse ? 'Search titles' : preview ? 'Search catalogue' : 'Search library'}
        aria-label={preview || browse ? 'Search movies, anime and series' : 'Search saved titles'} defaultValue={term} />
      {preview && type && <input type="hidden" name="type" value={type} />}
      <button type="submit" aria-label="Search"><Search size={18} aria-hidden /></button>
    </form>;
  }
  return <div className="archive-shell" data-lights={lights ? 'on' : 'off'}>
    <div className="cinema-light" aria-hidden="true" />
    <header className="studio-bar">
      <Wordmark />
      {navigation(false)}
      <div className="studio-tools">
      <button className="mobile-search" title="Search" aria-label="Search" aria-haspopup="dialog" onClick={openSearch}>
        <Search size={19} aria-hidden />
      </button>
      {!preview && <Link href="/library?status=planned" className="quick-saved" aria-label="Open watchlist" title="Watchlist"><Bookmark size={18} aria-hidden /></Link>}
      {preview ? <Link className="studio-login" href="/login"><UserRound size={17} aria-hidden />Sign in</Link> :
        <Link className="studio-profile" aria-current={pathname.startsWith("/settings") ? "page" : undefined} href="/settings" title={profileName ? profileName + ' · Settings' : 'Profile and settings'} aria-label="Profile and settings">
          <Settings size={19} aria-hidden />
        </Link>}
      <button type="button" className="light-switch" role="switch" aria-label="Cinema lights" aria-checked={lights} onClick={toggleLights} title="Cinema lights"><span>Lights</span><i /></button>
      </div>
    </header>
    {browse && recent.length > 0 && <div className="browse-search">
      <div className="search-pills">{recent.map(value=><span key={value}>
        <Link href={(preview?'/?q=':'/search?q=')+encodeURIComponent(value)+(preview?'#archive':'')}>{value}</Link>
        <button aria-label={'Remove '+value} onClick={()=>remember(recent.filter(v=>v!==value))}><X size={14}/></button>
      </span>)}</div>
    </div>}
    {navigation(true)}
    <dialog ref={mobileSearch} className="lookup-sheet" aria-label={preview || browse ? 'Search catalogue' : 'Search library'}
      onClick={event => { if(event.target === mobileSearch.current) mobileSearch.current.close(); }}>
      <section>
        <header><h2>{preview || browse ? 'Search catalogue' : 'Search library'}</h2>
          <button aria-label="Close search" onClick={() => mobileSearch.current?.close()}><X size={19} aria-hidden /></button>
        </header>
        {search()}
        {!preview && !browse && <Link href="/search" onClick={() => mobileSearch.current?.close()}>Search catalogue <ArrowUpRight size={17} aria-hidden /></Link>}
      </section>
    </dialog>
    <dialog ref={more} className="journal-menu" aria-label="More destinations"
      onClick={event => { if (event.target === more.current) more.current.close(); }}>
      <div className="form-links"><h2>More</h2><button type="button" className="sheet-close" aria-label="Close" onClick={()=>more.current?.close()}><X size={19} aria-hidden /></button></div>
      {others.map(([name,href,icon])=><Link key={name} href={href} aria-current={active === href ? "page" : undefined} onClick={()=>more.current?.close()}><ArchiveIcon name={icon}/>{name}<ChevronRight size={16} aria-hidden /></Link>)}
    </dialog>
    <div className="archive-workspace">
      {!preview && <SearchPalette />}
      {children}
    </div>
  </div>;
}
