import { PosterRail } from '@/components/poster-rail';
import { Screening } from '@/components/screening';
import { Poster } from '@/components/poster';
import { discoverTitles, trailerUrl } from '@/lib/providers/tmdb';
import { JournalField } from '@/components/journal-field';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { artwork } from '@/lib/artwork';
import { AddEntry, EditEntry, ProgressButton } from '@/components/entry-forms';
import { ListMembership } from '@/components/list-controls';
import { SharePanel } from '@/components/share-panel';
import { siteOrigin } from '@/lib/site';
import { titleHref } from '@/lib/artwork';
import { serverClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { getOrCacheTitle } from '@/lib/providers';
import { titleIdentity } from '@/lib/validation/title';
import { sampleArchive } from '@/lib/sample-archive';
import { ArrowUpRight, LibraryBig } from 'lucide-react';

export const dynamic = 'force-dynamic';
type TitleProps = { params: Promise<{ kind: string; id: string }> };

export async function generateMetadata({ params }: TitleProps): Promise<Metadata> {
  const { kind, id } = await params;
  const identity = titleIdentity.safeParse({ source: kind === 'anime' ? 'anilist' : 'tmdb', source_kind: kind, external_id: id });
  if (!identity.success) return { robots: { index: false } };
  const title = await getOrCacheTitle(identity.data).catch(() => null);
  const sample = sampleArchive.find(({ title }) => title.source_kind === kind && title.external_id === identity.data.external_id);
  if (!title) return sample ? { title: sample.title.name } : { robots: { index: false } };
  return {
    title: title.name,
    description: title.overview ?? undefined,
    openGraph: { title: title.name, images: [new URL(`/api/og/title/${kind}-${id}`, siteOrigin())] },
  };
}

export default async function TitlePage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const identity = titleIdentity.safeParse({ source: kind === 'anime' ? 'anilist' : 'tmdb', source_kind: kind, external_id: id });
  if (!identity.success) notFound();
  const title = await getOrCacheTitle(identity.data).catch(() => null);
  if (!title) {
    const item = sampleArchive.find(({ title }) => title.source_kind === kind && title.external_id === identity.data.external_id);
    if (!item) notFound();
    const cover = artwork(item.title.source, item.title.poster_path, 'w500');
    return <article className="container-width page-stack">
      <Link href="/#archive">← Browse the library</Link>
      <div className="title-heading">
        {cover && <Image className="title-backdrop" alt="" src={cover} width={192} height={288} preload />}
        <div><h1>{item.title.name}</h1><p>{item.title.media_type} · {item.title.release_date?.slice(0,4)} · {item.genre}</p></div>
      </div>
      <div className="screen-actions">
        <Screening kind={identity.data.source_kind} id={identity.data.external_id} name={item.title.name} />
        <Link className="button secondary" href="/login">Sign in to add this title</Link>
      </div>
    </article>;
  }
  const db = await serverClient();
  const session = await db?.auth.getClaims();
  const userId = session?.data?.claims.sub;
  const ownEntry = db && userId ? await db.from('entries').select('*').eq('title_id', title.id).eq('user_id', userId).maybeSingle() : null;
  const entry = ownEntry?.data;
  const [trailer,suggestions,watched]=await Promise.all([
    title.source==='tmdb' ? trailerUrl(title.source_kind,title.external_id).catch(()=>null) : null,
    title.source==='tmdb' ? discoverTitles(title).catch(()=>[]) : [],
    db && userId ? db.from('entries').select('title:titles(source_kind,external_id)').eq('user_id',userId).eq('status','completed') : null,
  ]);
  const completed=new Set(watched?.data?.flatMap(e=>e.title?[e.title.source_kind+':'+e.title.external_id]:[]));
  const similar=watched?.error?[]:suggestions.filter(t=>!completed.has(t.source_kind+':'+t.external_id)).slice(0,6);
  const note = entry && db ? await db.from('journal_notes').select('body').eq('entry_id',entry.id).maybeSingle() : null;
  const lists = db && userId && entry ? await db.from('lists').select('id,name').eq('user_id', userId).order('name') : null;

  const cover = artwork(title.source, title.poster_path, 'w500');
  const seasons = Array.isArray(title.seasons) ? title.seasons : [];
  return (
    <article className="title-details">
      <header className="title-hero">
        <div className="container-width title-heading">
          {cover && <Image className="title-backdrop" alt="" src={cover} width={192} height={288} preload />}
          <div>
            <p className="credits">{[title.release_date?.slice(0, 4), title.media_type, title.runtime_minutes && `${title.runtime_minutes} min`].filter(Boolean).join(' · ')}</p>
            <h1>{title.name}</h1>
            {title.genres.length > 0 && <p className="title-genres">{title.genres.join(' · ')}</p>}
          </div>
          <div className="screen-actions">
            <Screening key={title.id} kind={identity.data.source_kind} id={identity.data.external_id} name={title.name} standalone={title.source_kind==='anime' && title.episode_count===1} />
            {trailer && <a className="button secondary title-trailer" href={trailer} rel="noreferrer" target="_blank" aria-label="Watch trailer on YouTube">
              Trailer<ArrowUpRight size={15} aria-hidden />
            </a>}
          </div>
        </div>
      </header>
      <div className="container-width page-stack">
        {title.overview && <section className="title-synopsis"><h2>Synopsis</h2><p>{title.overview}</p></section>}
        {entry ? <EditEntry entry={entry} title={title} /> : userId ?
          <section className="title-add"><h2>Your collection</h2><AddEntry title={title} /></section> :
          <Link className="button" href="/login">Sign in to add this title</Link>}
        {seasons.length > 0 && <details className="title-seasons"><summary>Seasons</summary><ul>
          {seasons.map((season, index) => {
            if (!season || typeof season !== 'object' || Array.isArray(season) || typeof season.name !== 'string') return null;
            return <li key={index}><span>{season.name} {typeof season.episode_count === 'number' && <small>{season.episode_count} {season.episode_count === 1 ? 'episode' : 'episodes'}</small>}</span>
              {entry && typeof season.season_number === 'number' && season.season_number > 0 && <ProgressButton id={entry.id} season={season.season_number} />}
            </li>;
          })}
        </ul></details>}
        <div className="title-tools">
          {entry && <div className="title-personal">
            <details>
              <summary><LibraryBig size={18} aria-hidden />Add to shelf</summary>
              <ListMembership entry={entry.id} choices={lists?.data ?? []} />
              <Link href="/lists">Manage shelves</Link>
            </details>
            <JournalField entry={entry.id} body={note?.data?.body} />
          </div>}
          <SharePanel path={titleHref(title)} cards={[{ name: 'Title', path: `/api/og/title/${kind}-${id}` }]} />
        </div>
        {similar.length>0 && <PosterRail heading="Similar titles">{similar.map(t=><Poster key={titleHref(t)} title={t}/>)}</PosterRail>}
      </div>
    </article>
  );
}
