import { ImageResponse } from 'next/og';
import { z } from 'zod';
import { artwork } from '@/lib/artwork';
import { brand } from '@/lib/brand';
import { getPublicCollection } from '@/lib/public-collection';
import { getOrCacheTitle } from '@/lib/providers';
import type { TitleSummary } from '@/lib/providers/types';
import { titleIdentity } from '@/lib/validation/title';

export const dynamic = 'force-dynamic';
const category = z.enum(['profile', 'title', 'top-four', 'year']);
const size = z.enum(['wide', 'story']);
const noCache = { 'Cache-Control': 'private, no-store, max-age=0' };

export async function GET(request: Request, { params }: { params: Promise<{ kind: string; key: string }> }) {
  const url = new URL(request.url);
  const raw = await params;
  const kind = category.safeParse(raw.kind);
  const shape = size.safeParse(url.searchParams.get('size') || 'wide');
  if (!kind.success || !shape.success) return new Response(null, { status: 400, headers: noCache });
  const story = shape.data === 'story';
  const width = story ? 1080 : 1200;
  const height = story ? 1920 : 630;
  let title: string;
  let subtitle: string;
  let posters: TitleSummary[];
  if (kind.data === 'title') {
    const [sourceKind, id, rest] = raw.key.split('-');
    const identity = titleIdentity.safeParse({ source: sourceKind === 'anime' ? 'anilist' : 'tmdb', source_kind: sourceKind, external_id: id });
    if (rest || !identity.success) return new Response(null, { status: 400, headers: noCache });
    const heading = await getOrCacheTitle(identity.data);
    if (!heading) return new Response(null, { status: 404, headers: noCache });
    title = heading.name;
    subtitle = [heading.media_type, heading.release_date?.slice(0, 4)].filter(Boolean).join(' · ');
    posters = [heading];
  } else {
    const collection = await getPublicCollection(raw.key);
    if (!collection) return new Response(null, { status: 404, headers: noCache });
    const name = collection.profile.display_name || raw.key;
    const favorites = collection.entries.filter((entry) => entry.is_favorite);
    if (kind.data === 'year') {
      const year = new Date().getUTCFullYear();
      const finished = collection.entries.filter((entry) => entry.finished_on?.startsWith(String(year)));
      title = `${name} watched in ${year}`;
      subtitle = `${finished.length} public titles finished · @${raw.key}`;
      posters = finished.slice(0, 4).map((entry) => entry.title);
    } else {
      title = kind.data === 'top-four' ? `${name}’s top four` : name;
      subtitle = `@${raw.key} · ${collection.entries.length} public titles`;
      posters = (kind.data === 'top-four' ? favorites : [...favorites, ...collection.entries.filter((entry) => !entry.is_favorite)])
        .slice(0, 4).map((entry) => entry.title);
    }
  }

  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: story ? 64 : 24, width: '100%', height: '100%', padding: story ? 80 : 48, background: '#101011', color: '#f3f2ef' }}>
      <div style={{ display: 'flex', color: '#d4d1ca', fontSize: 28 }}>{brand}</div>
      <div style={{ display: 'flex', fontSize: story ? 78 : 54, fontWeight: 700 }}>{title.slice(0, 110)}</div>
      <div style={{ display: 'flex', fontSize: 28, color: '#b4bcc9' }}>{subtitle}</div>
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
        {posters.map((poster) => {
          const src = artwork(poster.source, poster.poster_path, story ? 'w500' : 'w342');
          const posterWidth = story ? 380 : 165;
          const posterHeight = story ? 570 : 247;
          return src
            // ImageResponse renders images directly through Satori.
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key={poster.external_id} src={src} alt={poster.name} width={posterWidth} height={posterHeight} style={{ objectFit: 'cover', borderRadius: 12 }} />
            : <div key={poster.external_id} style={{ display: 'flex', width: posterWidth, height: posterHeight, padding: 12, alignItems: 'center', background: '#1c1c1e', fontSize: 20 }}>{poster.name}</div>;
        })}
      </div>
    </div>,
    { width, height, headers: noCache },
  );
}
