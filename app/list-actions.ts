'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { Result } from './entry-actions';
import { requireProfile } from '@/lib/supabase/server';
import { allowed } from '@/lib/rate-limit';

const settings = z.object({ name: z.string().trim().min(1).max(80), slug: z.string().regex(/^[a-z0-9-]{1,80}$/), description: z.string().trim().max(500), is_public: z.boolean() });
const id = z.uuid();
const failed = { ok: false, message: 'The shelf could not be changed. Check the details and try again.' } as const;

export async function changeList(_: Result | null, form: FormData): Promise<Result> {
  const operation = z.enum(['create', 'rename', 'delete', 'add', 'remove', 'reorder']).safeParse(form.get('operation'));
  const list = id.safeParse(form.get('list'));
  if (!operation.success || (operation.data !== 'create' && !list.success)) return failed;
  const listId = list.data ?? '';
  const { db, userId, profile } = await requireProfile();
  if (!(await allowed(db, 'write', userId))) return { ok: false, message: 'Too many edits. Try again in a minute.' };

  let target = '';
  if (operation.data === 'create' || operation.data === 'rename') {
    const input = settings.safeParse({ ...Object.fromEntries(form), is_public: form.get('is_public') === 'on' });
    if (!input.success) return failed;
    const query = operation.data === 'create'
      ? db.from('lists').insert({ ...input.data, user_id: userId })
      : db.from('lists').update(input.data).eq('id', listId).eq('user_id', userId);
    const { data, error } = await query.select('id').maybeSingle();
    if (error?.code === '23505') return { ok: false, message: 'You already use that shelf address.' };
    if (error || !data) return failed;
    if (operation.data === 'create') target = `/lists/${data.id}`;
  } else if (operation.data === 'delete') {
    const { error } = await db.from('lists').delete().eq('id', listId).eq('user_id', userId);
    if (error) return failed;
    target = '/lists';
  } else {
    const entry = id.safeParse(form.get('entry'));
    const before = z.uuid().nullable().safeParse(form.get('before') || null);
    if (!entry.success || !before.success) return failed;
    if (operation.data === 'remove') {
      const { error } = await db.from('list_items').delete().eq('list_id', listId).eq('entry_id', entry.data);
      if (error) return failed;
    } else {
      const { data, error } = await db.rpc('place_list_item', {
        p_list: listId, p_entry: entry.data, ...(before.data ? { p_before: before.data } : {}),
      });
      if (error || !data) return failed;
    }
  }

  revalidatePath('/lists', 'layout');
  revalidatePath('/title', 'layout');
  if (profile.username) revalidatePath(`/u/${profile.username}`, 'layout');
  if (target) redirect(target);
  return { ok: true, message: 'Shelf updated.' };
}
