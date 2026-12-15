'use server';

import { z } from 'zod';
import type { Result } from './entry-actions';
import { getPublicProfile } from '@/lib/public-collection';
import { allowed } from '@/lib/rate-limit';
import { requireProfile } from '@/lib/supabase/server';
import { username } from '@/lib/validation/profile';

const report = z.object({ username, reason: z.string().trim().min(3).max(500) });

export async function reportProfile(_: Result | null, form: FormData): Promise<Result> {
  const data = report.safeParse(Object.fromEntries(form));
  if (!data.success) return { ok: false, message: 'Enter a reason between 3 and 500 characters.' };
  const { db, userId } = await requireProfile();
  if (!(await allowed(db, 'report', userId))) return { ok: false, message: 'Report limit reached. Try again in a minute.' };
  const target = await getPublicProfile(data.data.username);
  if (!target || target.profile.id === userId) return { ok: false, message: 'This profile cannot be reported.' };
  const { error } = await db.from('reports').insert({ reporter_id: userId, reported_user_id: target.profile.id, reason: data.data.reason });
  return error ? { ok: false, message: 'The report could not be submitted.' } : { ok: true, message: 'Report submitted.' };
}
