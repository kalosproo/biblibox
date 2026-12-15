import { z } from 'zod';
import { status } from './entries';
import { mediaType } from './title';

const optionalDate = z.iso.date().nullable().catch(null);
export const importedFields = z.object({
  status: status.catch('planned'),
  rating: z.number().min(.5).max(10).multipleOf(.5).nullable().catch(null),
  review: z.string().max(4000).nullable().catch(null),
  is_private: z.boolean().catch(false),
  is_favorite: z.boolean().catch(false),
  has_spoilers: z.boolean().catch(false),
  episodes_watched: z.number().int().min(0).max(100000).catch(0),
  rewatch_count: z.number().int().min(0).max(10000).catch(0),
  started_on: optionalDate,
  finished_on: optionalDate,
  type_override: mediaType.nullable().catch(null),
});

export function normalizeImport(row: Record<string, string>) {
  return importedFields.parse({
    ...row,
    rating: row.rating ? Number(row.rating) : null,
    episodes_watched: Number(row.episodes_watched),
    rewatch_count: Number(row.rewatch_count),
    is_private: row.is_private === 'true',
    is_favorite: row.is_favorite === 'true',
    has_spoilers: row.has_spoilers === 'true',
  });
}
