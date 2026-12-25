import Image from 'next/image';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { artwork, titleHref } from '@/lib/artwork';
import { sampleArchive } from '@/lib/sample-archive';
import { browseFeed } from '@/lib/providers/tmdb';
import { PosterRail } from './poster-rail';

const scores = [8.1,8.5,8.5,8.9,7.7,8.5,7.6,8.6,7.3,8.4];
const picks = sampleArchive.map(({title,backdrop},i)=>({title,backdrop,rating:scores[i]})).filter(row=>row.title.poster_path);

export async function MovieBoard() {
  const [daily,weekly,tv] = await Promise.all((['day','week','shows'] as const).map(key=>browseFeed(key).catch(()=>[])));
  const ranked = daily.slice(0,10);
  const used = new Set(ranked.map(row=>titleHref(row.title)));
  const trending = weekly.filter(row=>!used.has(titleHref(row.title)));
  const rows = [
    {name:ranked.length ? 'Top '+ranked.length+' today' : 'Biblibox picks', cards:ranked.length ? ranked : picks},
    {name:weekly.length ? 'Trending now' : 'Movie favorites', cards:weekly.length ? [...trending,...weekly.filter(row=>used.has(titleHref(row.title)))] : picks.filter(row=>row.title.source_kind==='movie').reverse()},
    {name:tv.length ? 'New seasons & episodes' : 'Shows to explore', cards:tv.length ? tv : picks.filter(row=>row.title.source_kind==='tv')},
  ];
  return <div className="movie-board" id="browse">
    {[1,0,2].map(index=>{const {name,cards}=rows[index];return <PosterRail key={name} heading={name}>
      {cards.slice(0,index===1?8:14).map(({title,rating,backdrop},i)=>{
        const poster=(index===1 && artwork(title.source,backdrop ?? null,'w500')) || artwork(title.source,title.poster_path);
        return <Link className="browse-tile" key={titleHref(title)} href={titleHref(title)} prefetch={false}>
          <div className="browse-art">
            {poster && <Image src={poster} alt="" fill sizes={index===1?'(max-width:650px) 48vw, 320px':'(max-width:650px) 40vw, 200px'} loading={index===1 && i<4?'eager':'lazy'} />}
            {index===0 && <b>{i+1}</b>}
            {index===2 && tv.length>0 && <small>On this week</small>}
          </div>
          <strong>{title.name}</strong>
          <span><em><Star aria-hidden size={13} fill="currentColor"/>{rating ? rating.toFixed(1) : 'NR'}</em>{title.release_date?.slice(0,4)}<i/>{title.source_kind==='tv'?'Show':'Movie'}</span>
        </Link>;
      })}
    </PosterRail>})}
    <div className="board-credit">{daily.length ? 'Ranked by TMDB daily trends' : 'Starter catalogue · Selected picks'} <Link href="#journal">My journal ↓</Link></div>
  </div>;
}
