import { randomInt } from 'node:crypto';
import Link from 'next/link';
import { Poster } from '@/components/poster';
import { PosterRail } from '@/components/poster-rail';
import { ProgressButton } from '@/components/entry-forms';
import { loadEntries } from '@/lib/entries';
import { requireProfile } from '@/lib/supabase/server';

export const metadata = { title: 'Home', robots: { index: false } };

export default async function Home() {
  const { db, userId, profile } = await requireProfile();
  const entries = await loadEntries(db, userId);
  const watching = entries.filter(({ status }) => status === 'watching');
  const planned = entries.filter(({ status }) => status === 'planned');
  const favorites = entries.filter(({ is_favorite }) => is_favorite);
  const recent = [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 12);
  const pick = planned.length ? planned[randomInt(planned.length)] : null;
  return <section className="container-width page-stack">
    <h1>{profile.display_name ? `Welcome, ${profile.display_name}` : 'Home'}</h1>
    {profile.is_public && !profile.is_hidden && <Link className="button secondary" href={`/u/${profile.username}`}>View and share your public profile</Link>}
    {!entries.length && <><p>Your collection starts with one title.</p><Link className="button" href="/search">Find a title</Link></>}
    {watching.length > 0 && <PosterRail heading="Now watching">{watching.map((entry) => <div key={entry.id} className="entry-editor">
      <Poster title={entry.title} />
      {entry.title.source_kind !== 'movie' && <ProgressButton id={entry.id} />}
    </div>)}</PosterRail>}
    {pick && <PosterRail heading="Tonight’s pick"><Poster title={pick.title} /></PosterRail>}
    {recent.length > 0 && <PosterRail heading="Recently added">{recent.map(({ id, title }) => <Poster key={id} title={title} />)}</PosterRail>}
    {favorites.length > 0 && <PosterRail heading="Favourites">{favorites.map(({ id, title }) => <Poster key={id} title={title} />)}</PosterRail>}
  </section>;
}
