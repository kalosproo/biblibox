'use server';

import { revalidatePath } from 'next/cache';
import { titleHref } from '@/lib/artwork';
import { getOrCacheTitle } from '@/lib/providers';
import { allowed } from '@/lib/rate-limit';
import { requireProfile } from '@/lib/supabase/server';
import { entryEdit, status } from '@/lib/validation/entries';
import { titleIdentity } from '@/lib/validation/title';

export type Result = { ok: true; message: string } | { ok: false; message: string };
const invalid = { ok: false, message: 'Check the details and try again.' } as const;
const failed = { ok: false, message: 'The collection could not be updated.' } as const;
const limited = { ok: false, message: 'Too many edits. Try again in a minute.' } as const;

function revalidate(username: string | null) {
  for (const path of ['/home', '/library', '/stats', '/lists', '/title']) revalidatePath(path, 'layout');
  if (username) revalidatePath(`/u/${username}`, 'layout');
}

export async function addEntry(_: Result | null, form: FormData): Promise<Result> {
  const identity = titleIdentity.safeParse(Object.fromEntries(form));
  const state = status.safeParse(form.get('status'));
  if (!identity.success || !state.success) return invalid;
  const { db, userId, profile } = await requireProfile();
  if (!(await allowed(db, 'write', userId))) return limited;

  try {
    const title = await getOrCacheTitle(identity.data);
    if (!title) return { ok: false, message: 'This title could not be found.' };
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await db.from('entries').upsert({
      user_id: userId, title_id: title.id, status: state.data,
      started_on: state.data === 'watching' ? today : null,
      finished_on: state.data === 'completed' ? today : null,
    }, { onConflict: 'user_id,title_id', ignoreDuplicates: true });
    if (error) return failed;
    revalidate(profile.username);
    revalidatePath(titleHref(title));
    return { ok: true, message: 'Title is in your collection.' };
  } catch {
    return failed;
  }
}

export async function editEntry(_: Result | null, form: FormData): Promise<Result> {
  const input = entryEdit.safeParse({
    ...Object.fromEntries(form),
    type_override: form.get('type_override') || null,
    rating: form.get('rating') || null,
    started_on: form.get('started_on') || null,
    finished_on: form.get('finished_on') || null,
    has_spoilers: form.get('has_spoilers') === 'on',
    is_private: form.get('is_private') === 'on',
    is_favorite: form.get('is_favorite') === 'on',
  });
  if (!input.success) return invalid;
  const { db, userId, profile } = await requireProfile();
  if (!(await allowed(db, 'write', userId))) return limited;
  const { id, operation } = input.data;

  if (input.data.operation === 'save') {
    const { operation: _operation, id: _id, ...fields } = input.data;
    void _id;
    void _operation;
    if (fields.started_on && fields.finished_on && fields.started_on > fields.finished_on) return invalid;
    if (fields.status === 'completed' && !fields.finished_on) fields.finished_on = new Date().toISOString().slice(0, 10);
    const { data, error } = await db.from('entries').update(fields).eq('id', id).eq('user_id', userId).select('id').maybeSingle();
    if (error || !data) return failed;
  } else if (operation === 'remove') {
    const { error } = await db.from('entries').delete().eq('id', id).eq('user_id', userId);
    if (error) return failed;
  } else {
    const { data, error } = await db.rpc('advance_episode_progress', {
      p_entry: id, ...(input.data.operation === 'season' ? { p_season: input.data.season } : {}),
    });
    if (error || !data) return failed;
  }
  revalidate(profile.username);
  return { ok: true, message: operation === 'remove' ? 'Title removed.' : 'Collection updated.' };
}
