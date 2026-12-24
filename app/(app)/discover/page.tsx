import { discoverTitles } from '@/lib/providers/tmdb';
import { loadEntries } from '@/lib/entries';
import { requireProfile } from '@/lib/supabase/server';
import { titleHref } from '@/lib/artwork';
import { Poster } from '@/components/poster';
import { PosterRail } from '@/components/poster-rail';

export default async function Discover() {
  const {db,userId}=await requireProfile();
  const entries=await loadEntries(db,userId);
  const completed=entries.filter(e=>e.status==='completed');
  const seen=new Set(completed.map(e=>titleHref(e.title)));
  const seed=completed.filter(e=>e.title.source==='tmdb').sort((a,b)=>(b.rating??0)-(a.rating??0))[0];
  const genreWeights=new Map<string,number>();
  for(const e of completed) for(const genre of e.title.genres) genreWeights.set(genre,(genreWeights.get(genre)??0)+(e.rating??5));
  const preferred=[...entries.filter(e=>e.status==='planned')].sort((a,b)=>{
    const score=(genres:string[])=>genres.reduce((n,g)=>n+(genreWeights.get(g)??0),0);
    return score(b.title.genres)-score(a.title.genres);
  }).filter(e=>e.title.genres.some(g=>genreWeights.has(g))).slice(0,8);
  const shelves=await Promise.all([
    {heading:'Trending this week',request:discoverTitles()},
    ...(seed?[{heading:'Because you finished '+seed.title.name,request:discoverTitles(seed.title)}]:[])
  ].map(async shelf=>({heading:shelf.heading,titles:await shelf.request.catch(()=>null)})));
  return <section className="container-width page-stack"><h1>Discover</h1><p>{seed ? "Recommendations draw on your highest-rated completed TMDB title and the genres you finish most." : "Explore trending titles this week. Log a completed title to personalize your suggestions."}</p>{preferred.length>0 && <PosterRail heading="From your watchlist, by favourite genres">{preferred.map(e=><Poster key={e.id} title={e.title}/>)}</PosterRail>}{shelves.map(s=>{
    const visible=s.titles?.filter(t=>!seen.has(titleHref(t)));
    return visible?.length ? <PosterRail key={s.heading} heading={s.heading}>{visible.map(t=><Poster key={titleHref(t)} title={t}/>)}</PosterRail> :
    <section key={s.heading}><h2>{s.heading}</h2><p>{visible?'No unwatched suggestions in this group.':'Discovery is temporarily unavailable.'}</p></section>;
  })}</section>;
}
