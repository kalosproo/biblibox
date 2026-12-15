import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { z } from 'zod';
import { Poster } from '@/components/poster';
import { SharePanel } from '@/components/share-panel';
import { getPublicProfile } from '@/lib/public-collection';
import { siteOrigin } from '@/lib/site';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ username: string; slug: string }> };

async function load(params: Props['params']) {
  const { username, slug } = await params;
  if (!z.string().regex(/^[a-z0-9-]{1,80}$/).safeParse(slug).success) return null;
  const result = await getPublicProfile(username);
  if (!result) return null;
  const { db, profile } = result;
  const { data: list } = await db.from('lists').select('*').eq('user_id', profile.id).eq('slug', slug).eq('is_public', true).maybeSingle();
  return list ? { ...result, list } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { robots: { index: false, follow: false } };
  const title = data.list.name;
  const description = data.list.description ?? `A public shelf by @${data.profile.username}.`;
  const url = new URL(`/u/${data.profile.username}/lists/${data.list.slug}`, siteOrigin());
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, images: [new URL(`/api/og/profile/${data.profile.username}`, siteOrigin())] },
  };
}

export default async function PublicList({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { db, profile, list } = data;
  const { data: items, error } = await db.from('list_items').select('entry:entries!inner(id,title:titles!inner(*))')
    .eq('list_id', list.id).eq('entry.user_id', profile.id).eq('entry.is_private', false).order('position').order('entry_id');
  if (error) throw new Error('Could not load the shelf.');
  const profilePath = `/u/${profile.username}`;
  return <section className="container-width page-stack">
    <Link href={profilePath}>@{profile.username}</Link>
    <h1>{list.name}</h1>
    {list.description && <p>{list.description}</p>}
    <SharePanel path={`${profilePath}/lists/${list.slug}`} />
    {items.length ? <div className="poster-grid">{items.map(({ entry }) => <Poster key={entry.id} title={entry.title} />)}</div> : <p>This shelf has no public titles yet.</p>}
  </section>;
}
