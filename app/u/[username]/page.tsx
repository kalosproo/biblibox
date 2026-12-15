import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { artwork } from '@/lib/artwork';
import { ambientTone } from '@/lib/palette';
import { getPublicCollection, getPublicProfile } from '@/lib/public-collection';
import { siteOrigin } from '@/lib/site';
import { Poster } from '@/components/poster';
import { PosterRail } from '@/components/poster-rail';
import { SharePanel } from '@/components/share-panel';
import { ReportForm } from '@/components/report-form';
import { collectionStats } from '@/lib/stats';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) return { robots: { index: false, follow: false } };
  const { profile } = data;
  const title = profile.display_name ?? username;
  const description = profile.bio || `${title}’s collection of movies, series and anime.`;
  const url = new URL(`/u/${username}`, siteOrigin());
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, images: [new URL(`/api/og/profile/${username}`, siteOrigin())] } };
}

export default async function Profile({ params }: Props) {
  const { username } = await params;
  const collection = await getPublicCollection(username);
  if (!collection) notFound();
  const { db, profile, entries, lists } = collection;
  const favorites = entries.filter((entry) => entry.is_favorite).slice(0, 4);
  const watching = entries.filter((entry) => entry.status === 'watching');
  const reviews = entries.filter((entry) => entry.review?.trim()).slice(0, 6);
  const cover = favorites.find(({ title }) => title.backdrop_path)?.title;
  const hero = cover ? artwork(cover.source, cover.backdrop_path, 'w1280') : undefined;
  const avatar = profile.avatar_path?.startsWith(`${profile.id}/`)
    ? db.storage.from('avatars').getPublicUrl(profile.avatar_path).data.publicUrl : null;
  const path = `/u/${profile.username}`;
  return <article>
    <header className="title-hero" style={{ backgroundColor: ambientTone(cover?.palette ?? null) }}>
      {hero && <Image src={hero} alt="" fill preload sizes="100vw" />}
      <div className="container-width title-heading">
        {avatar && <Image className="profile-avatar" src={avatar} alt="" width={72} height={72} unoptimized />}
        <p className="credits">@{profile.username}</p>
        <h1>{profile.display_name ?? profile.username}</h1>
        {profile.bio && <p>{profile.bio}</p>}
      </div>
    </header>
    <div className="container-width page-stack">
      <SharePanel path={path} cards={[
        { name: 'Profile', path: `/api/og/profile/${profile.username}` },
        { name: 'Top four', path: `/api/og/top-four/${profile.username}` },
        { name: 'Year in review', path: `/api/og/year/${profile.username}` },
      ]} />
      {favorites.length > 0 && <PosterRail heading="Top four">{favorites.map(({ id, title }) => <Poster key={id} title={title} />)}</PosterRail>}
      {watching.length > 0 && <PosterRail heading="Now watching">{watching.map(({ id, title }) => <Poster key={id} title={title} />)}</PosterRail>}
      {reviews.length > 0 && <section className="entry-editor"><h2>Recent reviews</h2>
        {reviews.map((entry) => <article key={entry.id} className="public-review">
          <h3>{entry.title.name}</h3>
          {entry.rating !== null && <p className="credits">{entry.rating}/10</p>}
          {entry.has_spoilers ? <details><summary>Show spoiler review</summary><p>{entry.review}</p></details> : <p>{entry.review}</p>}
        </article>)}
      </section>}
      {entries.length === 0 && <p>This collection has no public titles yet.</p>}
      {entries.length > 0 && <section><h2>Watch stats</h2><p className="credits">{entries.length} titles · {collectionStats(entries).hours} hours watched (estimated)</p><Link href={`${path}/stats`}>See watch stats</Link></section>}
      {lists.length > 0 && <section><h2>Shelves</h2><ul className="compact-list">{lists.map(({ name, slug, description }) => <li key={slug}><Link href={`${path}/lists/${slug}`}>{name}</Link><span>{description}</span></li>)}</ul></section>}
      <ReportForm username={username} />
    </div>
  </article>;
}
