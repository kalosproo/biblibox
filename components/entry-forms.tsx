'use client';
import { GlassCheckbox } from '@/components/glass-controls';

import { GlassSelect } from '@/components/glass-controls';


import { useActionState } from 'react';
import { addEntry, editEntry, type Result } from '@/app/entry-actions';
import { statuses, types, type Entry } from '@/lib/entries';
import type { Title, TitleSummary } from '@/lib/providers/types';

const statusLabel:Record<string,string>={planned:'Plan to watch',watching:'Watching',completed:'Completed',paused:'On hold',dropped:'Dropped'};

function Feedback({ result }: { result: Result | null }) {
  return result && <p className="feedback-panel" role={result.ok?"status":"alert"}>{result.message}</p>;
}

export function AddEntry({ title }: { title: TitleSummary }) {
  const [result, action, pending] = useActionState(addEntry, null);
  return (
    <form className="form-stack" action={action}>
      <input type="hidden" name="source" value={title.source} />
      <input type="hidden" name="source_kind" value={title.source_kind} />
      <input type="hidden" name="external_id" value={title.external_id} />
      <label>Status<GlassSelect label="Status" name="status" defaultValue="completed">{statuses.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}</GlassSelect></label>
      <button className="button" disabled={pending}>{pending?"Adding…":"Add to collection"}</button>
      <Feedback result={result} />
    </form>
  );
}

export function ProgressButton({ id, season }: { id: string; season?: number }) {
  const [result, action, pending] = useActionState(editEntry, null);
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="id" value={id} />
      {season && <input type="hidden" name="season" value={season} />}
      <button className="button secondary" name="operation" value={season ? 'season' : 'increment'} disabled={pending}>{season ? 'Mark season done' : '+1 episode'}</button>
      <Feedback result={result} />
    </form>
  );
}

export function EditEntry({ entry, title }: { entry: Entry; title: Title }) {
  const [result, action, pending] = useActionState(editEntry, null);
  const [removeResult, remove, removing] = useActionState(editEntry, null);

  return (
    <section className="entry-editor">
      <h2>Your collection</h2>
      {title.source_kind !== 'movie' && <><p>{entry.episodes_watched}{title.episode_count ? ` of ${title.episode_count}` : ''} episodes watched</p><ProgressButton id={entry.id} /></>}
      <form className="form-stack" action={action} key={entry.updated_at}>
        <input type="hidden" name="id" value={entry.id} />
        <div className="filter-grid">
          <label>Status<GlassSelect label="Status" name="status" defaultValue={entry.status}>{statuses.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}</GlassSelect></label>
          <label>Media type<GlassSelect label="Media type" name="type_override" defaultValue={entry.type_override ?? ''}><option value="">Default ({title.media_type})</option>{types.filter((type) => type !== title.media_type).map((type) => <option key={type}>{type}</option>)}</GlassSelect></label>
          <label>Rating out of 10<input name="rating" type="number" min=".5" max="10" step=".5" defaultValue={entry.rating ?? ''} /></label>
          <label>Rewatches<input name="rewatch_count" type="number" min="0" max="10000" defaultValue={entry.rewatch_count} /></label>
          <label>Started<input name="started_on" type="date" defaultValue={entry.started_on ?? ''} /></label>
          <label>Finished<input name="finished_on" type="date" defaultValue={entry.finished_on ?? ''} /></label>
        </div>
        <label>Review<textarea name="review" maxLength={4000} rows={4} defaultValue={entry.review ?? ''} /></label>
        <GlassCheckbox label="Contains spoilers" name="has_spoilers" defaultChecked={entry.has_spoilers} />
        <GlassCheckbox label="Favourite" name="is_favorite" defaultChecked={entry.is_favorite} />
        <GlassCheckbox label="Private entry" name="is_private" defaultChecked={entry.is_private} />
        <button name="operation" value="save" className="button" disabled={pending}>Save entry</button>
      </form>
      <Feedback result={result} />
      <form action={remove}><input type="hidden" name="id" value={entry.id} /><button className="button secondary" name="operation" value="remove" disabled={removing}>Remove from collection</button></form>
      <Feedback result={removeResult} />
    </section>
  );
}
