import { z } from 'zod';
import { statuses } from '../entries';
import { mediaType } from './title';

export const status = z.enum(statuses);
const id = z.uuid();
export const entryEdit = z.discriminatedUnion('operation', [
  z.object({ operation: z.literal('save'), id, status, type_override: mediaType.nullable(), rating: z.coerce.number().min(.5).max(10).multipleOf(.5).nullable(), review: z.string().max(4000), has_spoilers: z.boolean(), is_private: z.boolean(), is_favorite: z.boolean(), rewatch_count: z.coerce.number().int().min(0).max(10000), started_on: z.iso.date().nullable(), finished_on: z.iso.date().nullable() }),
  z.object({ operation: z.literal('remove'), id }),
  z.object({ operation: z.literal('increment'), id }),
  z.object({ operation: z.literal('season'), id, season: z.coerce.number().int().positive().max(10000) }),
]);
