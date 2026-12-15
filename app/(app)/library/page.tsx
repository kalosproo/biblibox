import Link from 'next/link';
import { z } from 'zod';
import { Poster } from '@/components/poster';
import { titleHref } from '@/lib/artwork';
import { loadEntries, statuses, types } from '@/lib/entries';
import { requireProfile } from '@/lib/supabase/server';

const filters = z.object({
  q: z.string().trim().max(100).catch(''), type: z.enum(types).or(z.literal('')).catch(''),
  status: z.enum(statuses).or(z.literal('')).catch(''), genre: z.string().max(100).catch(''),
  year: z.string().regex(/^[0-9]{4}$/).or(z.literal('')).catch(''),
  rating: z.enum(['', '2', '4', '6', '8', '10']).catch(''),
  sort: z.enum(['recent', 'title', 'rating', 'year']).catch('recent'),
  view: z.enum(['posters', 'list']).catch('posters'),
});

export const metadata = { title: 'Library', robots: { index: false } };

export default async function Library({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { db, userId } = await requireProfile();
  const options = filters.parse(await searchParams);
  const entries = await loadEntries(db, userId);
  const genres = [...new Set(entries.flatMap(({ title }) => title.genres))].sort();
  const years = [...new Set(entries.flatMap(({ title }) => title.release_date ? [title.release_date.slice(0, 4)] : []))].sort().reverse();
  const visible = entries.filter(({ title, type_override, status, rating }) =>
    (!options.q || title.name.toLowerCase().includes(options.q.toLowerCase())) &&
    (!options.type || (type_override ?? title.media_type) === options.type) &&
    (!options.status || status === options.status) &&
    (!options.genre || title.genres.includes(options.genre)) &&
    (!options.year || title.release_date?.startsWith(options.year)) &&
    (!options.rating || (rating ?? 0) >= Number(options.rating))
  );
  if (options.sort === 'title') visible.sort((a, b) => a.title.name.localeCompare(b.title.name));
  if (options.sort === 'rating') visible.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  if (options.sort === 'year') visible.sort((a, b) => (b.title.release_date ?? '').localeCompare(a.title.release_date ?? ''));

  return (
    <section className="container-width page-stack">
      <h1>Library</h1>
      {entries.length > 0 && <form className="form-stack">
        <div className="filter-grid">
          <label>Search library<input name="q" type="search" defaultValue={options.q} maxLength={100} /></label>
          <label>Type<select name="type" defaultValue={options.type}><option value="">All types</option>{types.map((type) => <option key={type}>{type}</option>)}</select></label>
          <label>Status<select name="status" defaultValue={options.status}><option value="">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
          <label>Genre<select name="genre" defaultValue={options.genre}><option value="">All genres</option>{genres.map((genre) => <option key={genre}>{genre}</option>)}</select></label>
          <label>Year<select name="year" defaultValue={options.year}><option value="">All years</option>{years.map((year) => <option key={year}>{year}</option>)}</select></label>
          <label>Minimum rating<select name="rating" defaultValue={options.rating}><option value="">Any rating</option>{[2, 4, 6, 8, 10].map((rating) => <option key={rating}>{rating}</option>)}</select></label>
          <label>Sort by<select name="sort" defaultValue={options.sort}><option value="recent">Recently updated</option><option value="title">Title</option><option value="rating">Highest rating</option><option value="year">Release year</option></select></label>
          <label>View<select name="view" defaultValue={options.view}><option value="posters">Posters</option><option value="list">Compact list</option></select></label>
        </div>
        <div className="form-links"><button className="button">Apply filters</button><Link className="button secondary" href="/library">Clear</Link></div>
      </form>}
      {!entries.length ? <><p>Your collection is empty.</p><Link className="button" href="/search">Find a title</Link></> :
        !visible.length ? <p>No titles match these filters.</p> :
          options.view === 'posters' ? <div className="poster-grid">{visible.map(({ id, title, type_override }) => <Poster key={id} title={{ ...title, media_type: type_override ?? title.media_type }} />)}</div> :
            <ul className="compact-list">{visible.map((entry) => <li key={entry.id}><Link href={titleHref(entry.title)}>{entry.title.name}</Link><span>{entry.status}</span><span>{entry.rating ? `${entry.rating}/10` : 'Unrated'}</span></li>)}</ul>}
    </section>
  );
}
