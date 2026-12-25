import { languageName, statusLabel, typeLabel } from '@/lib/journal-labels';
import { GlassCheckbox } from '@/components/glass-controls';
import { GlassSelect } from '@/components/glass-controls';
import { Check, Plus, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { z } from 'zod';
import { Poster } from '@/components/poster';
import { titleHref } from '@/lib/artwork';
import { loadJournalIndex, statuses, types } from '@/lib/entries';
import { ArchiveShell } from '@/components/archive-shell';
import PublicLibrary from '@/app/(marketing)/page';
import { requireProfile, serverClient } from '@/lib/supabase/server';

const filters = z.object({
  page:z.coerce.number().int().min(1).catch(1), q: z.string().trim().max(100).catch(''), type: z.enum(types).or(z.literal('')).catch(''),
  status: z.enum(statuses).or(z.literal('')).catch(''), language: z.string().max(12).catch(''), genre: z.string().max(100).catch(''),
  year: z.string().regex(/^[0-9]{4}$/).or(z.literal('')).catch(''),
  rating: z.enum(['', '2', '4', '6', '8', '10']).catch(''),
  sort: z.enum(['recent', 'finished', 'title', 'rating', 'year']).catch('recent'),
  view: z.enum(['posters', 'list']).catch('posters'),
  favorite: z.literal('1').optional().catch(undefined),
});

export const metadata = { title: 'Library', robots: { index: false } };

export default async function Library({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sessionClient = await serverClient();
  const claims = await sessionClient?.auth.getClaims();
  if (!claims?.data?.claims.sub) return <PublicLibrary searchParams={searchParams} />;
  const { db, userId, profile } = await requireProfile();
  const options = filters.parse(await searchParams);
  const entries = await loadJournalIndex(db, userId);
  const genres = [...new Set(entries.flatMap(({ title }) => title.genres))].sort();
  const years = [...new Set(entries.flatMap(({ title }) => title.release_date ? [title.release_date.slice(0, 4)] : []))].sort().reverse();
  const visible = entries.filter(({ title, type_override, status, rating, is_favorite }) =>
    (!options.q || title.name.toLowerCase().includes(options.q.toLowerCase())) &&
    (!options.type || (type_override ?? title.media_type) === options.type) &&
    (!options.status || status === options.status) &&
    (!options.language || title.original_language === options.language) &&
    (!options.genre || title.genres.includes(options.genre)) &&
    (!options.year || title.release_date?.startsWith(options.year)) &&
    (!options.rating || (rating ?? 0) >= Number(options.rating)) &&
    (!options.favorite || is_favorite)
  );
  if (options.sort === 'finished') visible.sort((a,b) => (b.finished_on ?? '').localeCompare(a.finished_on ?? ''));
  if (options.sort === 'title') visible.sort((a, b) => a.title.name.localeCompare(b.title.name));
  if (options.sort === 'rating') visible.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  if (options.sort === 'year') visible.sort((a, b) => (b.title.release_date ?? '').localeCompare(a.title.release_date ?? ''));

  const pages=Math.max(1,Math.ceil(visible.length/48));
  const currentPage=Math.min(pages,options.page);
  const pageEntries=visible.slice((currentPage-1)*48,currentPage*48);
  function pageHref(page:number) {
    const params=new URLSearchParams();
    for(const [key,value] of Object.entries<string | number | undefined>(options)) if(value) params.set(key,String(value));
    params.set('page',String(page));
    return '/library?'+params;
  }
  return (
    <ArchiveShell profileName={profile.display_name ?? profile.username}>
      <section className="container-width page-stack catalog-room">
      <header className="catalog-cover library-cover"><div><h1>{options.favorite ? 'Favorites' : options.status === 'planned' ? 'Watchlist' : options.status === 'completed' ? 'Completed' : 'Library'}</h1><p>{visible.length} {visible.length === 1 ? 'title' : 'titles'} in this view</p></div><Link className="button" href="/search"><Plus size={18} aria-hidden />Log a title</Link></header>
      <nav className="journal-tabs" aria-label="Active filters">
        {Object.entries<string | number | undefined>(options).filter(([key,value]) => value && !["page","sort","view"].includes(key)).map(([key,value]) => {
          const params = new URLSearchParams(pageHref(1).split("?")[1]);
          params.delete(key);
          return <Link key={key} href={"/library?" + params} aria-label={"Remove " + key + " filter"}>{key === "favorite" ? "Favorites" : key === "language" ? languageName(String(value)) : key === "type" ? typeLabel[String(value)] : key === "status" ? statusLabel[String(value)] : String(value)} ×</Link>;
        })}
      </nav>
      {entries.length > 0 && <form key={pageHref(1)} className="form-stack glass-controls library-filters">
        <div className="filter-grid">
          <label className="saved-query">Search library<span><Search size={17} aria-hidden /><input placeholder="Search saved titles" name="q" type="search" defaultValue={options.q} maxLength={100} /></span></label>
          <label>Type<GlassSelect label="Type" name="type" defaultValue={options.type}><option value="">All types</option>{types.map((type) => <option key={type} value={type}>{typeLabel[type]}</option>)}</GlassSelect></label>
          <label>Status<GlassSelect label="Status" name="status" defaultValue={options.status}><option value="">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}</GlassSelect></label>
          <details className="advanced-filters"><summary><span><SlidersHorizontal size={16} aria-hidden />More filters</span></summary><div><label>Original language<GlassSelect label="Original language" name="language" defaultValue={options.language}><option value="">All languages</option>{[...new Set(entries.flatMap(e => e.title.original_language ? [e.title.original_language] : []))].sort().map(code => <option key={code} value={code}>{languageName(code)}</option>)}</GlassSelect></label>
          <label>Genre<GlassSelect label="Genre" name="genre" defaultValue={options.genre}><option value="">All genres</option>{genres.map((genre) => <option key={genre}>{genre}</option>)}</GlassSelect></label>
          <label>Year<GlassSelect label="Year" name="year" defaultValue={options.year}><option value="">All years</option>{years.map((year) => <option key={year}>{year}</option>)}</GlassSelect></label>
          <label>Minimum rating<GlassSelect label="Minimum rating" name="rating" defaultValue={options.rating}><option value="">Any rating</option>{[2, 4, 6, 8, 10].map((rating) => <option key={rating}>{rating}</option>)}</GlassSelect></label>
          <label>Sort by<GlassSelect label="Sort by" name="sort" defaultValue={options.sort}><option value="recent">Recently updated</option><option value="finished">Recently watched</option><option value="title">Title</option><option value="rating">Highest rating</option><option value="year">Release year</option></GlassSelect></label>
          <label>View<GlassSelect label="View" name="view" defaultValue={options.view}><option value="posters">Posters</option><option value="list">Compact list</option></GlassSelect></label>
          <GlassCheckbox label="Favorites only" name="favorite" value="1" defaultChecked={options.favorite === '1'} /></div></details>
        </div>
        <div className="form-links"><button className="button"><Check size={17} aria-hidden />Apply filters</button><Link className="button secondary" href="/library"><RotateCcw size={15} aria-hidden />Clear</Link></div>
      </form>}
      {!entries.length ? <><p>Your collection is empty.</p><Link className="button" href="/search">Find a title</Link></> :
        !visible.length ? <div className="feedback-panel" role="status"><strong>No matches in your library.</strong><p>Try another filter or search the catalogue to add a title.</p><Link className="button secondary" href={"/search?q=" + encodeURIComponent(options.q)}>Search catalogue</Link></div> :
          options.view === 'posters' ? <div className="poster-grid">{pageEntries.map(({ id, title, type_override, status }) => <Poster key={id} status={statusLabel[status]} title={{ ...title, media_type: type_override ?? title.media_type }} />)}</div> :
            <ul className="compact-list">{pageEntries.map((entry) => <li key={entry.id}><Link href={titleHref(entry.title)}>{entry.title.name}</Link><span>{statusLabel[entry.status]}</span><span>{entry.rating ? `${entry.rating}/10` : 'Unrated'}</span></li>)}</ul>}
      {pages>1 && <nav className="form-links" aria-label="Library pages">{currentPage>1 && <Link href={pageHref(currentPage-1)}>Previous</Link>}<span>Page {currentPage} of {pages}</span>{currentPage<pages && <Link href={pageHref(currentPage+1)}>Next</Link>}</nav>}
      </section>
    </ArchiveShell>
  );
}
