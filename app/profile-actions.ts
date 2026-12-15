'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { allowed } from '@/lib/rate-limit';
import { adminClient } from '@/lib/supabase/admin';
import { requireUser } from '@/lib/supabase/server';
import { profileFields } from '@/lib/validation/profile';

const avatarKinds = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp']]);
const avatarFile = z.file().max(2 * 1024 * 1024).mime([...avatarKinds.keys()]);

export async function saveProfile(form: FormData) {
  const { db, userId } = await requireUser();
  const context = z.enum(['onboarding', 'settings']).safeParse(form.get('context'));
  const path = context.data === 'onboarding' ? '/onboarding' : '/settings';
  const fail = (notice: string) => redirect(`${path}?notice=${notice}`);
  const fields = profileFields.safeParse({
    username: form.get('username'), display_name: form.get('display_name'),
    bio: form.get('bio') ?? '', is_public: form.get('is_public') === 'on',
  });
  const candidate = form.get('avatar');
  const avatar = candidate instanceof File && candidate.size ? avatarFile.safeParse(candidate) : null;
  if (!context.success || !fields.success || avatar?.success === false) return fail('invalid');
  if (!(await allowed(db, 'write', userId))) return fail('limited');

  const previous = await db.from('profiles').select('username,avatar_path').eq('id', userId).single();
  if (previous.error) return fail('failed');

  let uploaded: string | undefined;
  if (avatar?.success) {
    uploaded = `${userId}/${randomUUID()}.${avatarKinds.get(avatar.data.type)}`;
    const result = await db.storage.from('avatars').upload(uploaded, avatar.data, { contentType: avatar.data.type });
    if (result.error) return fail('avatar');
  }
  const { error } = await db.from('profiles').update({
    ...fields.data,
    ...(uploaded ? { avatar_path: uploaded } : {}),
  }).eq('id', userId);
  if (error) {
    if (uploaded) await db.storage.from('avatars').remove([uploaded]);
    return fail(error.code === '23505' ? 'taken' : 'failed');
  }
  if (uploaded && previous.data.avatar_path?.startsWith(`${userId}/`)) {
    await db.storage.from('avatars').remove([previous.data.avatar_path]);
  }
  if (previous.data.username) revalidatePath(`/u/${previous.data.username}`, 'layout');
  revalidatePath(`/u/${fields.data.username}`, 'layout');
  revalidatePath('/settings');
  redirect(path === '/onboarding' ? '/home' : '/settings?notice=saved');
}

export async function deleteAccount(form: FormData) {
  const { db, userId } = await requireUser();
  if (!z.literal('DELETE').safeParse(form.get('confirmation')).success) redirect('/settings?notice=confirmation');
  if (!(await allowed(db, 'write', userId))) redirect('/settings?notice=limited');

  let failed = false;
  try {
    const admin = adminClient();
    const bucket = admin.storage.from('avatars');
    for (;;) {
      const { data, error } = await bucket.list(userId, { limit: 100 });
      if (error) throw error;
      if (!data.length) break;
      const removed = await bucket.remove(data.map(({ name }) => `${userId}/${name}`));
      if (removed.error) throw removed.error;
    }
    const result = await admin.auth.admin.deleteUser(userId);
    if (result.error) throw result.error;
  } catch {
    failed = true;
  }
  if (failed) redirect('/settings?notice=failed');
  await db.auth.signOut({ scope: 'local' });
  redirect('/');
}
