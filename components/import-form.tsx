'use client';

import { useActionState, useState } from 'react';
import { reviewImport, saveImport } from '@/app/import-actions';

export function ImportForm() {
  const [review, scan, scanning] = useActionState(reviewImport, null);
  return <>
    <form className="form-stack" action={scan}>
      <label>CSV file<input type="file" name="csv" accept=".csv,text/csv" required /></label>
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
        {row.matches.map((match, matchIndex) => <option key={matchIndex} value={matchIndex}>{match.name} · {match.release_date?.slice(0, 4) || 'Unknown year'} · {match.media_type}</option>)}
      </select>
    </label>)}
    <input type="hidden" name="selection" value={JSON.stringify(selected)} />
    <button className="button" type="submit" disabled={pending || selected.length === 0}>Import {selected.length} selected</button>
    {result && <p role="status">{result}</p>}
  </form>;
}
