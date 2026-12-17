import { CalendarDay, GoalRing, Stat } from '@/components/insight-controls';
import { JournalField } from '@/components/journal-field';
import Link from 'next/link';
import { requireProfile } from '@/lib/supabase/server';
import { loadEntries } from '@/lib/entries';
import { collectionStats } from '@/lib/stats';
import { Stats } from '@/components/stats';

export const metadata = {title:'Insights', robots:{index:false}};
export default async function Insights() {
  const {db,userId} = await requireProfile();
  const entries = await loadEntries(db,userId);
  const finished = entries.filter(e => e.status === 'completed');
  const rated = finished.flatMap(e => e.rating === null ? [] : [e.rating]);
  const days = new Map<string,number>();
  for (const e of finished) if(e.finished_on) days.set(e.finished_on,(days.get(e.finished_on) ?? 0)+1);
  const today = new Date();
  const month = today.toISOString().slice(0,7);
  const {data:goal}=await db.from('monthly_goals').select('target').eq('user_id',userId).eq('month',month+'-01').maybeSingle();
  const count=finished.filter(e=>e.finished_on?.startsWith(month)).length;
  return <section className="container-width page-stack"><h1>Insights</h1>
    <div className="stats-grid"><Stat value={finished.length} label="Completed titles" /><Stat value={rated.length} label="Rated completions" /></div><p>{finished.length} completed · {rated.length ? (rated.reduce((a,b)=>a+b,0)/rated.length).toFixed(1) + '/10 average personal rating' : 'No completed titles rated yet'}</p>
    <h2>Completions over the last 52 weeks</h2>
    <div className="insights-calendar">{Array.from({length:364},(_,i)=>{
      const day = new Date(today.getTime()-(363-i)*86400000).toISOString().slice(0,10);

      return <CalendarDay key={day} date={day} count={days.get(day) ?? 0}/>;
    })}</div>
    {finished.length>0 && <section><h2>Collection milestone</h2><p>{[1,5,10,25,50,100,250,500,1000].filter(n=>n<=finished.length).at(-1)} completed titles reached.</p></section>}
    <h2>This month</h2>{goal && <GoalRing count={count} target={goal.target} />}<p>{count} completed{goal && " of " + goal.target + " planned"}</p><JournalField target={goal?.target}/>
    <Link className="button secondary" href="/wrapped">Open your annual recap</Link>
    <Stats data={collectionStats(entries)} />
  </section>;
}
