import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Stats } from '@/components/stats';
import { getPublicCollection, getPublicProfile } from '@/lib/public-collection';
import { collectionStats } from '@/lib/stats';
import { siteOrigin } from '@/lib/site';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const result = await getPublicProfile(username);
  if (!result) return { robots: { index: false, follow: false } };
  const title = `${result.profile.display_name || username}’s watch stats`;
  return { title, openGraph: { title, images: [new URL(`/api/og/year/${username}`, siteOrigin())] } };
}

export default async function PublicStats({ params }: Props) {
  const { username } = await params;
  const collection = await getPublicCollection(username);
  if (!collection) notFound();
  return <section className="container-width page-stack">
    <Link href={`/u/${username}`}>@{username}</Link>
    <h1>Watch stats</h1>
    {collection.entries.length ? <Stats data={collectionStats(collection.entries)} /> : <p>This collection has no public watch history yet.</p>}
  </section>;
}
