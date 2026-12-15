import type { Database, MediaType } from '@/lib/supabase/database.types';

export type Title = Database['public']['Tables']['titles']['Row'];
export type TitleDetails = Omit<Title, 'id' | 'palette' | 'fetched_at'>;
export type TitleSummary = Pick<Title, 'source' | 'source_kind' | 'external_id' | 'media_type' | 'name' | 'poster_path' | 'release_date'>;
export type Kind = 'movie' | 'tv' | 'anime';
export interface MediaProvider {
  search(query: string, type?: MediaType): Promise<TitleSummary[]>;
  getDetails(kind: Kind, id: number): Promise<TitleDetails | null>;
}
