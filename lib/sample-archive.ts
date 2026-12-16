import type { ArchiveItem } from '@/components/archive-grid';
import type { MediaType } from '@/lib/supabase/database.types';

const backdrops: Partial<Record<number, string>> = {
  693134: '/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
  157336: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
  335984: '/ilRyazdMJwN05exqhwK4tMKBYZs.jpg',
};

export const sampleArchive: ArchiveItem[] = [
  sampleTitle('Dune: Part Two', 693134, 'movie', 'movie', '2024-02-27', '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', 'Sci-Fi'),
  sampleTitle('Interstellar', 157336, 'movie', 'movie', '2014-11-05', '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', 'Sci-Fi'),
  sampleTitle('Spirited Away', 129, 'movie', 'anime', '2001-07-20', '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg', 'Fantasy'),
  sampleTitle('Breaking Bad', 1396, 'tv', 'series', '2008-01-20', '/ggFHVNu6YYI5L9pCfOacjizRGt.jpg', 'Crime'),
  sampleTitle('The Batman', 414906, 'movie', 'movie', '2022-03-02', '/74xTEgt7R36Fpooo50r9T25onhq.jpg', 'Crime'),
  sampleTitle('Your Name.', 372058, 'movie', 'anime', '2016-08-26', '/q719jXXEzOoYaps6babgKnONONX.jpg', 'Romance'),
  sampleTitle('Blade Runner 2049', 335984, 'movie', 'movie', '2017-10-04', '/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg', 'Sci-Fi'),
  sampleTitle('Stranger Things', 66732, 'tv', 'series', '2016-07-15', '/uOOtwVbSr4QDjAGIifLDwpb2Pdl.jpg', 'Mystery'),
  sampleTitle('Eega', 148265, 'movie', 'movie', '2012-07-06', null, 'Fantasy'),
  sampleTitle('Severance', 95396, 'tv', 'series', '2022-02-18', '/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg', 'Thriller'),
];

function sampleTitle(name: string, external_id: number, source_kind: 'movie' | 'tv', media_type: MediaType, release_date: string, poster_path: string | null, genre: string): ArchiveItem {
  return { title: { name, source: 'tmdb', source_kind, external_id, release_date, media_type, poster_path }, genre, backdrop: backdrops[external_id] };
}
