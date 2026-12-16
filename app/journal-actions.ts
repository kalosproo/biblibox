'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireProfile } from '@/lib/supabase/server';
import { allowed } from '@/lib/rate-limit';

export async function saveJournalField(_: string, form:FormData) {
  const {db,userId}=await requireProfile();
  if (!await allowed(db,'write',userId)) return 'Too many changes. Try again shortly.';
  if(form.get('field')==='goal') {
    const target=z.coerce.number().int().min(1).max(999).safeParse(form.get('target'));
    if(!target.success) return 'Enter a target between 1 and 999.';
    const month=new Date().toISOString().slice(0,7)+'-01';
    const {error}=await db.from('monthly_goals').upsert({user_id:userId,month,target:target.data});
    if(error) return 'Could not save your goal. Try again.';
    revalidatePath('/insights');
    return 'Goal saved.';
  }
  const entry=z.uuid().safeParse(form.get('entry'));
  const body=z.string().trim().max(4000).safeParse(form.get('body'));
  if(!entry.success || !body.success) return 'Check your note and try again.';
  const {error}=await db.from('journal_notes').upsert({entry_id:entry.data,body:body.data});
  if(error) return 'Could not save your note. Try again.';
  revalidatePath('/title/[kind]/[id]','page');
  return 'Private note saved.';
}
