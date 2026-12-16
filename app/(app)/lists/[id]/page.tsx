import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ListForm, ListMembership, ListOrder } from '@/components/list-controls';
import { loadEntries } from '@/lib/entries';
import { requireProfile } from '@/lib/supabase/server';

export const metadata = { title: 'Edit shelf', robots: { index: false } };

export default async function Shelf({ params }: { params: Promise<{ id: string }> }) {
  const parsed = z.uuid().safeParse((await params).id);
  if (!parsed.success) notFound();
  const { db, userId } = await requireProfile();
  const [{ data: list }, { data: membership, error }, entries] = await Promise.all([
    db.from('lists').select('*').eq('id', parsed.data).eq('user_id', userId).maybeSingle(),
    db.from('list_items').select('entry_id').eq('list_id', parsed.data).order('position').order('entry_id'),
    loadEntries(db, userId),
  ]);
  if (!list) notFound();
  if (error) throw new Error('Could not load shelf items.');
  const entriesById = new Map(entries.map((entry) => [entry.id, entry]));
  const items = membership.flatMap(({ entry_id }) => {
    const entry = entriesById.get(entry_id);
    return entry ? [{ id: entry.id, title: entry.title }] : [];
  });
  const memberIds = new Set(membership.map((item) => item.entry_id));
  return <section className="container-width page-stack collection-room"><header className="collection-cover"><span>{list.is_public ? "Public shelf" : "Private shelf"} · {items.length} {items.length === 1 ? "title" : "titles"}</span><h1>{list.name}</h1>
    {list.description && <p>{list.description}</p>}
    </header>{!items.length && <p>This shelf is empty.</p>}
    <ListOrder id={list.id} items={items} />
    <details className="collection-panel" open><summary>Add a title</summary><ListMembership list={list.id} choices={entries.filter(({ id }) => !memberIds.has(id)).map(({ id, title }) => ({ id, name: title.name }))} /></details>
    <details className="collection-panel"><summary>Edit shelf settings</summary><ListForm list={list} /></details>
  </section>;
}
