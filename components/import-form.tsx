'use client';

import { startTransition, useActionState, useState } from 'react';
import { reviewImport, saveImport } from '@/app/import-actions';

import { readEntries } from '@/lib/guest-records';

export function ImportForm() {
  const [review, scan, scanning] = useActionState(reviewImport, null);
  const [offset,setOffset]=useState(0);
  const [notice,setNotice]=useState('');
  function scanGuest() {
    try {
      const entries=readEntries();
      const rows=entries.slice(offset,offset+25);
      if(!rows.length) {setNotice('No guest entries found in this browser.');return;}
      const quote=(v:string)=>'"'+v.replaceAll('"','""')+'"';
      const csv=['title,status,finished_on,type_override,is_private',...rows.map(e=>[
        e.name,'completed',e.finished,{'Movies':'movie','Anime':'anime','Web series':'series'}[e.category],'true'
      ].map(quote).join(','))].join('\n');
      const data=new FormData();
      data.set('csv',new File([csv],'guest-journal.csv',{type:'text/csv'}));
      setNotice('Reviewing entries '+(offset+1)+'–'+(offset+rows.length)+' of '+entries.length+'.');
      setOffset(offset+rows.length<entries.length ? offset+rows.length : 0);
      startTransition(()=>scan(data));
    } catch {setNotice('Could not read the journal saved in this browser.');}
  }
  return <>
    <button type="button" className="button secondary" disabled={scanning} onClick={scanGuest}>{offset?'Review next guest entries':'Review guest journal'}</button>
    <p role="status">{notice}</p>
    <form className="form-stack" action={scan}>
      <label>History file<input type="file" name="csv" accept=".csv,.json,text/csv,application/json" required /></label>
      <button className="button" disabled={scanning}>{scanning ? 'Matching…' : 'Find matches'}</button>
    </form>
    {review && <p role="status">{review.message}</p>}
    {review && review.rows.length > 0 && <Review key={JSON.stringify(review.rows)} rows={review.rows} />}
  </>;
}

function Review({ rows }: { rows: NonNullable<Awaited<ReturnType<typeof reviewImport>>>['rows'] }) {
  const [choice, setChoice] = useState<Record<number, string>>({});
  const [result, submit, pending] = useActionState(saveImport, null);
  const selected = rows.flatMap((row, index) => {
    const match = row.matches[Number(choice[index] || -1)];
    if (!match) return [];
    const { source, source_kind, external_id } = match;
    return [{ identity: { source, source_kind, external_id }, entry: row.entry }];
  });
  return <form action={submit} className="form-stack">
    <h2>Review matches</h2>
    {rows.map((row, index) => <label key={index}>
      {row.title} {row.year && `(${row.year})`}
      <select value={choice[index] ?? ''} onChange={(event) => setChoice({ ...choice, [index]: event.target.value })}>
        <option value="">{row.matches.length ? 'Skip this title' : 'No matches found'}</option>
        {row.matches.map((match, matchIndex) => <option key={matchIndex} value={matchIndex} disabled={row.existing.includes(match.source+':'+match.source_kind+':'+match.external_id)}>{row.existing.includes(match.source+':'+match.source_kind+':'+match.external_id) ? 'Already saved · ' : ''}{match.name} · {match.release_date?.slice(0, 4) || 'Unknown year'} · {match.media_type}</option>)}
      </select>
    </label>)}
    <input type="hidden" name="selection" value={JSON.stringify(selected)} />
    <button className="button" type="submit" disabled={pending || selected.length === 0}>Import {selected.length} selected</button>
    {result && <p role="status">{result}</p>}
  </form>;
}
