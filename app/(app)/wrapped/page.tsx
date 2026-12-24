import { languageName } from '@/lib/journal-labels';
import { requireProfile } from '@/lib/supabase/server';
import { loadEntries } from '@/lib/entries';
import { collectionStats } from '@/lib/stats';
import { RecapImage } from '@/components/recap-image';
import Link from 'next/link';

export const metadata = { title:'Biblibox Wrapped', robots:{index:false} };
export default async function Wrapped({searchParams}:{searchParams:Promise<{year?:string}>}) {
  const {db,userId}=await requireProfile();
  const entries=(await loadEntries(db,userId)).filter(e=>e.status==='completed' && e.finished_on);
  const years=[...new Set([String(new Date().getFullYear()),...entries.map(e=>e.finished_on!.slice(0,4))])].sort().reverse();
  const selected=(await searchParams).year;
  const year=selected && years.includes(selected) ? selected : years[0];
  const watched=entries.filter(e=>e.finished_on!.startsWith(year));
  const stats=collectionStats(watched);
  const best=[...watched].filter(e=>e.rating!==null).sort((a,b)=>b.rating!-a.rating!).slice(0,5);
  const rewatches=watched.reduce((n,e)=>n+e.rewatch_count,0);
  const personality=rewatches>watched.length/2?'The revisitor':stats.genres.length>=5?'The genre explorer':stats.genres[0]?stats.genres[0][0]+' devotee':'The archivist';
  const month=[...stats.months].sort((a,b)=>b[1]-a[1])[0];
  return <section className="container-width page-stack"><h1>Biblibox Wrapped</h1>
    <form><label>Recap year <select defaultValue={year} name="year">{years.map(y=><option key={y}>{y}</option>)}</select></label> <button className="button">View recap</button></form>
    {watched.length ? <><section className="recap-slide"><h2>Your {year} in film and television</h2><strong>{watched.length} completed</strong><p>{stats.hours} estimated hours for these titles, including logged rewatches.</p></section>
    <section className="recap-slide"><h2>Your highest ratings</h2>{best.length ? <ol>{best.map(e=><li key={e.id}>{e.title.name} · {e.rating}/10</li>)}</ol> : <p>Rate a finished title to include it here.</p>}</section>
    <section className="recap-slide"><h2>Your watching patterns</h2><p>{personality} · {stats.genres.length} genres and {rewatches} logged rewatches among these titles.</p>{stats.genres[0] && <strong>{stats.genres[0][0]}</strong>}{stats.languages[0] && <p>Most-watched original language · {languageName(stats.languages[0][0])}</p>}{month && <p>Most active month: {month[0]} · {month[1]} completed</p>}</section></> : <p>No titles have a completion date in {year}.</p>}
    {watched.length>0 && <RecapImage year={year} lines={[watched.length+' completed titles',stats.hours+' estimated hours',...(best[0]?['Highest rated: '+best[0].title.name]:[]),...(stats.genres[0]?['Favourite genre: '+stats.genres[0][0]]:[])]}/>}
    <Link href="/insights">Back to Insights</Link></section>;
}
