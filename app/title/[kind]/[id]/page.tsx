import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { artwork } from '@/lib/artwork';
import { getOrCacheTitle } from '@/lib/providers';
import { titleIdentity } from '@/lib/validation/title';

export const metadata: Metadata = { robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function TitlePage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const identity = titleIdentity.safeParse({ source: kind === 'anime' ? 'anilist' : 'tmdb', source_kind: kind, external_id: id });
  if (!identity.success) notFound();
  const title = await getOrCacheTitle(identity.data);
  if (!title) notFound();

  const backdrop = artwork(title.source, title.backdrop_path, 'w1280');
  const seasons = Array.isArray(title.seasons) ? title.seasons : [];
  return (
    <article>
      <header className="title-hero">
        {backdrop && <Image alt="" src={backdrop} fill preload sizes="100vw" />}
        <div className="container-width title-heading">
          <p className="credits">{[title.release_date?.slice(0, 4), title.media_type, title.runtime_minutes && `${title.runtime_minutes} min`].filter(Boolean).join(' · ')}</p>
          <h1>{title.name}</h1>
        </div>
      </header>
      <div className="container-width page-stack">
        {title.overview && <section><h2>Synopsis</h2><p>{title.overview}</p></section>}
        {title.genres.length > 0 && <p className="credits">{title.genres.join(' · ')}</p>}
        {seasons.length > 0 && <section><h2>Seasons</h2><ul>
          {seasons.map((season, index) => {
            if (!season || typeof season !== 'object' || Array.isArray(season) || typeof season.name !== 'string') return null;
            return <li key={index}>{season.name} {typeof season.episode_count === 'number' && `· ${season.episode_count} episodes`}</li>;
          })}
        </ul></section>}
      </div>
    </article>
  );
}
