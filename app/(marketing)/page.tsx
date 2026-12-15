import Image from 'next/image';
import Link from 'next/link';
import { artwork, titleHref } from '@/lib/artwork';
import type { TitleSummary } from '@/lib/providers/types';

const sample: TitleSummary[] = [
  { name: 'Dune: Part Two', source: 'tmdb', source_kind: 'movie', external_id: 693134, release_date: '2024-02-27', media_type: 'movie', poster_path: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg' },
  { name: 'Interstellar', source: 'tmdb', source_kind: 'movie', external_id: 157336, release_date: '2014-11-05', media_type: 'movie', poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg' },
  { name: 'Spirited Away', source: 'tmdb', source_kind: 'movie', external_id: 129, release_date: '2001-07-20', media_type: 'anime', poster_path: '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg' },
  { name: 'Blade Runner 2049', source: 'tmdb', source_kind: 'movie', external_id: 335984, release_date: '2017-10-04', media_type: 'movie', poster_path: '/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg' },
  { name: 'Severance', source: 'tmdb', source_kind: 'tv', external_id: 95396, release_date: '2022-02-18', media_type: 'series', poster_path: '/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg' },
];

export default function LandingPage() {
  return (
    <div className="container-width library-front">
      <section className="library-intro">
        <h1>A library for everything you watch.</h1>
        <p>Catalogue your films, anime and series. Keep a watchlist, record what you’ve seen and share your favourite shelves.</p>
        <div className="form-links">
          <Link className="button" href="/signup">Start your collection</Link>
          <Link className="button secondary" href="/login">Sign in</Link>
        </div>
      </section>
      <section className="catalogue-preview" aria-labelledby="sample-shelf">
        <h2 id="sample-shelf">Sample shelf</h2>
        <ul>
          {sample.map((title) => {
            const cover = artwork(title.source, title.poster_path);
            return (
              <li key={title.external_id}>
                <Link className="catalogue-record" href={titleHref(title)}>
                  {cover && <Image src={cover} alt="" width={32} height={48} />}
                  <span>{title.name}<small>{title.media_type}</small></span>
                  <span className="credits">{title.release_date?.slice(0, 4)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
