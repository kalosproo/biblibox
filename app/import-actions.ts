'use server';

import { historyRows } from '@/lib/validation/history';
import { parse } from 'csv-parse/sync';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getOrCacheTitle, searchTitles } from '@/lib/providers';
import type { TitleSummary } from '@/lib/providers/types';
import { allowed } from '@/lib/rate-limit';
import { requireProfile } from '@/lib/supabase/server';
import { importedFields, normalizeImport } from '@/lib/validation/import';
import { titleIdentity } from '@/lib/validation/title';

const fields = z.record(z.string(), z.string());
const batchSize = 25;
type ReviewRow = { existing: string[]; title: string; year: string; matches: TitleSummary[]; entry: ReturnType<typeof normalizeImport> };
type ReviewResult = { rows: ReviewRow[]; message: string };

export async function reviewImport(_: ReviewResult | null, form: FormData): Promise<ReviewResult> {
  const { db, userId } = await requireProfile();
  const file = z.file().min(1).max(512 * 1024).safeParse(form.get('csv'));
  if (!file.success) return { rows: [], message: 'Choose a CSV file under 512 KB.' };
  const allowedImport = await allowed(db, 'write', userId);
  if (!allowedImport) return { rows: [], message: 'Too many requests. Try again in a minute.' };
  let rows: Record<string, string>[];
  try {
    const content=await file.data.text();
    const raw: unknown = /^[\s\uFEFF]*[\[{]/.test(content) ? historyRows(JSON.parse(content)) : parse(content, { bom: true, columns: true, skip_empty_lines: true, max_record_size: 12000 });
    rows = z.array(fields).min(1).max(batchSize).parse(raw);
  } catch {
    return { rows: [], message: `Use a title CSV or compatible Trakt/Simkl history JSON with up to ${batchSize} rows per batch.` };
  }
  const {data:existing,error:lookupError}=await db.from('entries').select('title:titles(source,source_kind,external_id)').eq('user_id',userId);
  if(lookupError) return {rows:[],message:'Could not check the existing library. Try again.'};
  const identities=new Set(existing.flatMap(({title:t})=>t?[t.source+':'+t.source_kind+':'+t.external_id]:[]));
  const review: ReviewRow[] = [];
  for (let offset = 0; offset < rows.length; offset += 5) {
    review.push(...await Promise.all(rows.slice(offset, offset + 5).map(async (row) => {
      if (row['Letterboxd URI'] && row.Name) {
        row.title = row.Name; row.year = row.Year; row.status = 'completed';
        row.finished_on = row['Watched Date'] || ''; row.review = row.Review || ''; row.is_private = 'true';
        if (row.Rating) row.rating = String(Number(row.Rating) * 2);
      }
      const title = (row.title ?? '').trim().slice(0, 100);
      const year = /^[0-9]{4}$/.test(row.year ?? '') ? row.year : '';
      const identity = titleIdentity.safeParse(row);
      let matches: TitleSummary[] = [];
      try {
        if (identity.success && await allowed(db, 'search', userId)) {
          const match = await getOrCacheTitle(identity.data);
          if (match) matches = [match];
        } else if (title.length >= 2 && await allowed(db, 'search', userId)) {
          const results = await searchTitles(title);
          matches = results.sort((a, b) => Number(b.release_date?.startsWith(year)) - Number(a.release_date?.startsWith(year))).slice(0, 5);
        }
      } catch {
        // The row stays visible so the user can see and skip a failed match.
      }
      return { existing:matches.map(t=>t.source+':'+t.source_kind+':'+t.external_id).filter(id=>identities.has(id)), title: title || 'Untitled CSV row', year, matches, entry: normalizeImport(row) };
    })));
  }
  return { rows: review, message: 'Review the matches and choose which titles to import.' };
}

const input = z.array(z.object({ identity: titleIdentity, entry: importedFields })).min(1).max(batchSize);

export async function saveImport(_: string | null, form: FormData): Promise<string> {
  const { db, userId, profile } = await requireProfile();
  if (!(await allowed(db, 'write', userId))) return 'Too many requests. Try again in a minute.';
  const data = z.string().max(160000).safeParse(form.get('selection'));
  if (!data.success) return 'Choose at least one match.';
  let parsed: z.infer<typeof input>;
  try {
    parsed = input.parse(JSON.parse(data.data));
  } catch {
    return 'Choose at least one valid match.';
  }

  let added = 0;
  let failed = 0;
  const records = [];
  for (const item of parsed) {
    try {
      const title = await getOrCacheTitle(item.identity);
      if (!title) { failed += 1; continue; }
      records.push({ ...item.entry, user_id: userId, title_id: title.id });
    } catch {
      failed += 1;
    }
  }
  if (records.length) {
    const { data: created, error } = await db.from('entries').upsert(records, { onConflict: 'user_id,title_id', ignoreDuplicates: true }).select('id');
    if (error) return 'The import could not be saved. Try again.';
    added = created.length;
  }
  for (const path of ['/home', '/library', '/stats']) revalidatePath(path);
  if (profile.username) revalidatePath(`/u/${profile.username}`, 'layout');
  return `${added} imported · ${records.length - added} already in your collection · ${failed} unavailable`;
}
