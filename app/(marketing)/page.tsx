import { LandingHero } from '@/components/landing-hero';
import { Poster } from '@/components/poster';
import { PosterRail } from '@/components/poster-rail';
import type { TitleSummary } from '@/lib/providers/types';

const sample: TitleSummary[] = [
  { name: 'Dune: Part Two', source: 'tmdb', source_kind: 'movie', external_id: 693134, release_date: '2024-02-27', media_type: 'movie', poster_path: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg' },
  { name: 'Interstellar', source: 'tmdb', source_kind: 'movie', external_id: 157336, release_date: '2014-11-05', media_type: 'movie', poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg' },
  { name: 'Spirited Away', source: 'tmdb', source_kind: 'movie', external_id: 129, release_date: '2001-07-20', media_type: 'anime', poster_path: '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg' },
  { name: 'Blade Runner 2049', source: 'tmdb', source_kind: 'movie', external_id: 335984, release_date: '2017-10-04', media_type: 'movie', poster_path: '/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg' },
  { name: 'Severance', source: 'tmdb', source_kind: 'tv', external_id: 95396, release_date: '2022-02-18', media_type: 'series', poster_path: '/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg' },
];

export default function LandingPage() {
  return <>
    <LandingHero />
    <div className="container-width page-stack">
      <PosterRail heading="A sample shelf">{sample.map((title) => <Poster key={title.external_id} title={title} />)}</PosterRail>
    </div>
  </>;
}
