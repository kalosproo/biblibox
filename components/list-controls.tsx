'use client';
import { GlassCheckbox } from '@/components/glass-controls';

import { GlassSelect } from '@/components/glass-controls';


import { startTransition, useActionState, useRef, useState } from 'react';
import { changeList } from '@/app/list-actions';
import { Poster } from './poster';
import type { TitleSummary } from '@/lib/providers/types';

type ListFields = { id: string; name: string; slug: string; description: string | null; is_public: boolean };
type Choice = { id: string; name: string };
type Item = { id: string; title: TitleSummary };

export function ListForm({ list }: { list?: ListFields }) {
  const [result, action, pending] = useActionState(changeList, null);
  return (
    <form className="form-stack" action={action}>
      {list && <input type="hidden" name="list" value={list.id} />}
      <label>Name<input name="name" maxLength={80} required defaultValue={list?.name} /></label>
      <label>Shelf address<input name="slug" pattern="[a-z0-9\-]{1,80}" maxLength={80} required defaultValue={list?.slug} autoCapitalize="none" /></label>
      <label>Description<textarea name="description" maxLength={500} defaultValue={list?.description ?? ''} /></label>
      <GlassCheckbox name="is_public" defaultChecked={list?.is_public ?? true} label="Public shelf" toggle />
      <button className="button" name="operation" value={list ? 'rename' : 'create'} disabled={pending}>{list ? 'Save shelf' : 'Create shelf'}</button>
      {result && <p role="status">{result.message}</p>}
    </form>
  );
}

export function ListMembership({ entry, list, choices }: { entry?: string; list?: string; choices: Choice[] }) {
  const [result, action, pending] = useActionState(changeList, null);
  if (!choices.length) return <p>{entry ? 'Create a shelf to add this title.' : 'No more titles to add.'}</p>;
  return (
    <form action={action} className="form-stack membership-form">
      {entry && <input type="hidden" name="entry" value={entry} />}
      {list && <input type="hidden" name="list" value={list} />}
      <label>{entry ? 'Choose a shelf' : 'Choose a title'}<GlassSelect label={entry ? 'Choose a shelf' : 'Choose a title'} name={entry ? 'list' : 'entry'}>{choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}</GlassSelect></label>
      <button className="button" name="operation" value="add" disabled={pending}>Add to shelf</button>
      {result && <p role="status">{result.message}</p>}
    </form>
  );
}

export function ListOrder({ id, items }: { id: string; items: Item[] }) {
  const [result, run, pending] = useActionState(changeList, null);
  const [editing, setEditing] = useState(false);
  const dragged = useRef('');
  function update(operation: 'reorder' | 'remove' | 'delete', entry?: string, before?: string) {
    const data = new FormData();
    data.set('list', id);
    data.set('operation', operation);
    if (entry) data.set('entry', entry);
    if (before) data.set('before', before);
    startTransition(() => run(data));
  }
  return (
    <>
      <div className="collection-toolbar"><h2>On this shelf</h2><button className="button secondary" aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? "Done editing" : "Organize shelf"}</button></div>
      {items.length > 0 && <ol className="collection-grid">
        {items.map((item, index) => <li key={item.id} className="entry-editor" draggable={editing && !pending}
          onDragStart={(event) => { dragged.current = item.id; event.dataTransfer.setData('text/plain', item.id); event.dataTransfer.effectAllowed = 'move'; }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            if (!pending && dragged.current && dragged.current !== item.id) update('reorder', dragged.current, item.id);
          }}
          onDragEnd={() => { dragged.current = ''; }}>
          <Poster title={item.title} />
          {editing && <div className="collection-actions">
            <button className="button secondary" disabled={pending || index === 0} onClick={() => update('reorder', item.id, items[index - 1]?.id)} aria-label={`Move ${item.title.name} earlier`} title="Move earlier">Earlier</button>
            <button className="button secondary" disabled={pending || index === items.length - 1} onClick={() => update('reorder', item.id, items[index + 2]?.id)} aria-label={`Move ${item.title.name} later`} title="Move later">Later</button>
            <button className="button secondary" disabled={pending} onClick={() => update('remove', item.id)} aria-label={`Remove ${item.title.name}`} title="Remove from shelf">Remove</button>
          </div>}
        </li>)}
      </ol>}
      {editing && <button className="button secondary" disabled={pending} onClick={() => { if (window.confirm('Delete this shelf?')) update('delete'); }}>Delete shelf</button>}
      {result && <p role="status">{result.message}</p>}
    </>
  );
}
