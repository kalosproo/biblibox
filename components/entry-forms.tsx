'use client';
import { BookMarked, Check, Trash2 } from 'lucide-react';
import { GlassCheckbox, GlassSelect } from '@/components/glass-controls';
import { useActionState, useId, useRef } from 'react';
import { addEntry, editEntry, type Result } from '@/app/entry-actions';
import { statuses, types, type Entry } from '@/lib/entries';
import type { Title, TitleSummary } from '@/lib/providers/types';

import { statusLabel } from '@/lib/journal-labels';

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
  const confirmation = useRef<HTMLDialogElement>(null);
  const description = useId();
  const mediaNames = { movie: 'Movie', anime: 'Anime', series: 'Series' };

  return (
    <section className="entry-editor entry-card">
      <h2><BookMarked aria-hidden size={20} />Your collection</h2>
      {title.source_kind !== 'movie' && <div className="entry-progress"><p>{entry.episodes_watched}{title.episode_count ? ` of ${title.episode_count}` : ''} episodes watched</p><ProgressButton id={entry.id} /></div>}
      <form className="form-stack" action={action} key={entry.updated_at}>
        <input type="hidden" name="id" value={entry.id} />
        <div className="entry-fields">
          <label>Status<GlassSelect label="Status" name="status" defaultValue={entry.status}>{statuses.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}</GlassSelect></label>
          <label>Media type<GlassSelect label="Media type" name="type_override" defaultValue={entry.type_override ?? ''}><option value="">{mediaNames[title.media_type]} (auto)</option>{types.filter((type) => type !== title.media_type).map((type) => <option key={type} value={type}>{mediaNames[type]}</option>)}</GlassSelect></label>
          <label>Rating out of 10<input name="rating" type="number" placeholder="Unrated" min=".5" max="10" step=".5" defaultValue={entry.rating ?? ''} /></label>
          <label>Rewatches<input name="rewatch_count" type="number" min="0" max="10000" defaultValue={entry.rewatch_count} /></label>
          <label>Started<input name="started_on" type="date" defaultValue={entry.started_on ?? ''} /></label>
          <label>Finished<input name="finished_on" type="date" defaultValue={entry.finished_on ?? ''} /></label>
        </div>
        <label>Review<textarea name="review" placeholder="What stayed with you?" maxLength={4000} rows={3} defaultValue={entry.review ?? ''} /></label>
        <div className="entry-flags">
          <GlassCheckbox label="Contains spoilers" name="has_spoilers" defaultChecked={entry.has_spoilers} />
          <GlassCheckbox label="Favourite" name="is_favorite" defaultChecked={entry.is_favorite} />
          <GlassCheckbox label="Private entry" name="is_private" defaultChecked={entry.is_private} />
        </div>
        <div className="entry-actions">
          <button name="operation" value="save" className="button" disabled={pending || removing}><Check aria-hidden size={17}/>{pending ? 'Saving…' : 'Save entry'}</button>
          <button type="button" className="button secondary" disabled={pending || removing} aria-haspopup="dialog" onClick={() => confirmation.current?.showModal()}>
            <Trash2 size={16} aria-hidden />Remove from collection
          </button>
        </div>
      </form>
      <Feedback result={result} />
      <dialog ref={confirmation} className="entry-confirm" aria-label="Remove from collection" aria-describedby={description}>
        <h3>Remove from collection?</h3>
        <p id={description}>This permanently deletes your entry for <strong>{title.name}</strong>, including your review, private notes and watch progress.</p>
        <form action={remove}>
          <input type="hidden" name="id" value={entry.id} />
          <button type="button" className="button secondary" autoFocus onClick={() => confirmation.current?.close()} disabled={removing}>Cancel</button>
          <button className="button" name="operation" value="remove" disabled={removing}>{removing ? 'Removing…' : 'Remove entry'}</button>
        </form>
        <Feedback result={removeResult} />
      </dialog>
    </section>
  );
}
