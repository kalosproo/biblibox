import Image from 'next/image';
import { PosterLink } from './poster-link';
import { artwork, titleHref } from '@/lib/artwork';
import type { TitleSummary } from '@/lib/providers/types';

export function Poster({ title }: { title: TitleSummary }) {
  const src = artwork(title.source, title.poster_path);
  return (
    <PosterLink href={titleHref(title)}>
      <div className="poster-art">
        {src ? <Image src={src} fill alt="" sizes="(max-width: 600px) 34vw, 180px" /> : <span aria-hidden>{title.name}</span>}
      </div>
      <span className="poster-name">{title.name}</span>
      <small>{title.release_date?.slice(0, 4)} {title.media_type}</small>
    </PosterLink>
  );
}
