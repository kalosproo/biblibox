import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { artwork, titleHref } from '@/lib/artwork';
import { ArchiveIcon } from './archive-shell';
import { ArchiveGrid, type ArchiveItem } from './archive-grid';

const categories = [['', 'All', 'grid'], ['movie', 'Movies', 'movie'], ['anime', 'Anime', 'anime'], ['series', 'Series', 'series']] as const;

export function ArchiveDashboard({ items, featured, preview = false, type = '', total, profileName, extra }: {
  items: ArchiveItem[]; featured: ArchiveItem[]; preview?: boolean; type?: string; total?: number; profileName?: string | null; extra?: ReactNode;
}) {
  const stats = [
    [preview ? 'Titles to explore' : 'Titles Watched', preview ? total ?? items.length : items.filter(item => item.status === 'completed' || (item.episodesWatched ?? 0) > 0).length, 'movie'],
    [preview ? 'Movies' : 'Completed', items.filter(item => preview ? item.title.media_type === 'movie' : item.status === 'completed').length, 'check'],
    [preview ? 'Anime and series' : 'Watchlist', items.filter(item => preview ? item.title.media_type !== 'movie' : item.status === 'planned').length, 'saved'],
  ] as const;
  const base = preview ? '/' : '/home';

  return <div className="cinema-dashboard">
    <section className="cinema-banner">
      <Image src="/archive-cinema.webp" alt="" fill preload sizes="(max-width: 600px) 100vw, 80vw" />
      <div className="cinema-banner-copy">
        <p>{preview ? 'Welcome to Biblibox' : `Welcome back, ${profileName || 'Bujji'}`}</p>
        <h1>Your <em>Cinema</em> Library</h1>
        <p>Track, organize, and relive every movie, anime, and series you’ve watched.</p>
      </div>
      <nav className="cinema-categories" aria-label="Media type">
        {categories.map(([value,label,icon]) => <Link key={label} href={value ? `${base}?type=${value}#archive` : `${base}#archive`} aria-current={type === value ? 'page' : undefined}><ArchiveIcon name={icon} />{label}</Link>)}
      </nav>
    </section>
    <div className="cinema-metrics" aria-label="Library totals">
      {stats.map(([label,value,icon]) => <div key={label} className={`cinema-metric cinema-metric--${icon}`}>
        <span><ArchiveIcon name={icon} /></span><div><strong>{value.toLocaleString('en')}</strong><small>{label}</small></div>
      </div>)}
    </div>
    <section className="cinema-featured" aria-labelledby="cinema-featured">
      <div className="cinema-section-title"><h2 id="cinema-featured">{preview ? 'Featured Titles' : 'Continue Watching'}</h2>
        <Link href={preview ? '#archive' : '/library?status=watching'}>View All <span aria-hidden>→</span></Link>
      </div>
      {featured.length ? <div className="cinema-featured-grid">{featured.map(item => {
        const { title, backdrop, episodesWatched, episodeCount } = item;
        const poster = artwork(title.source, backdrop ?? title.poster_path, 'w500');
        const metadata = title.media_type === 'movie' ? `Movie · ${title.release_date?.slice(0,4) ?? '—'}` :
          episodesWatched != null && episodesWatched > 0 ? `${episodesWatched} episode${episodesWatched === 1 ? '' : 's'} watched` : title.media_type;
        return <Link key={titleHref(title)} href={titleHref(title)} className="cinema-feature">
          {poster && <Image fill alt="" src={poster} sizes="(max-width: 600px) 85vw, 29vw" />}
          <span><strong>{title.name}</strong><small>{metadata}</small></span><span className="cinema-open"><ArchiveIcon name="play" /></span>
          {episodeCount && episodesWatched != null ? <progress value={Math.min(episodesWatched, episodeCount)} max={episodeCount} aria-label={`${title.name} watch progress`} /> : null}
        </Link>;
      })}</div> : <p className="archive-empty">Titles you’re watching will appear here. <Link href="/search">Find a title</Link></p>}
    </section>
    <ArchiveGrid key={`${type}:${items.map(item => item.title.external_id).join(',')}`} items={items} preview={preview} initialType={type} />
    {extra}
  </div>;
}
