import { z } from 'zod';

export const mediaType = z.enum(['movie', 'series', 'anime']);
export const titleIdentity = z.discriminatedUnion('source', [
  z.object({ source: z.literal('tmdb'), source_kind: z.enum(['movie', 'tv']), external_id: z.coerce.number().int().min(1).max(2147483647) }),
  z.object({ source: z.literal('anilist'), source_kind: z.literal('anime'), external_id: z.coerce.number().int().min(1).max(2147483647) }),
]);
export const searchInput = z.object({
  q: z.string().trim().min(2).max(100),
  type: mediaType.optional(),
});
export type TitleIdentity = z.infer<typeof titleIdentity>;
