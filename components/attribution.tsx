import Image from 'next/image';

export function Attribution() {
  return <p className="attribution"><a href="https://www.themoviedb.org" aria-label="The Movie Database"><Image
    src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_square_2-d537fb228cf3ded904ef09b136fe3fec72548ebc1fea3fbbd1ad9e36364db38b.svg"
    width={40} height={29} alt="TMDB" unoptimized
  /></a> This product uses the TMDB API but is not endorsed or certified by TMDB.</p>;
}
