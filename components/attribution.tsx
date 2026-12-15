import Image from 'next/image';

export function Attribution() {
  return <p className="attribution"><a href="https://www.themoviedb.org" aria-label="The Movie Database"><Image
    src="https://upload.wikimedia.org/wikipedia/commons/8/89/Tmdb.new.logo.svg"
    width={40} height={29} alt="TMDB" unoptimized
  /></a> This product uses the TMDB API but is not endorsed or certified by TMDB.</p>;
}
