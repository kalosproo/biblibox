// Derived from the schema in supabase/migrations.
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };

export type MediaType = 'movie' | 'series' | 'anime';
export type WatchStatus = 'planned' | 'watching' | 'completed' | 'paused' | 'dropped';

type ProfilesRow = {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_path: string | null;
  is_public: boolean;
  is_hidden: boolean;
  created_at: string;
};

type TitlesRow = {
  id: string;
  source: string;
  source_kind: string;
  external_id: number;
  media_type: MediaType;
  name: string;
  original_language: string | null;
  original_name: string | null;
  overview: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string | null;
  genres: string[];
  runtime_minutes: number | null;
  episode_count: number | null;
  seasons: Json | null;
  palette: Json | null;
  fetched_at: string;
};

type EntriesRow = {
  id: string;
  user_id: string;
  title_id: string;
  status: WatchStatus;
  rating: number | null;
  review: string | null;
  has_spoilers: boolean;
  is_favorite: boolean;
  is_private: boolean;
  current_season: number | null;
  current_episode: number | null;
  episodes_watched: number;
  rewatch_count: number;
  started_on: string | null;
  finished_on: string | null;
  created_at: string;
  updated_at: string;
  type_override: MediaType | null;
};

type ListsRow = {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  description: string | null;
  is_public: boolean;
  created_at: string;
};

type ListItemsRow = {
  list_id: string;
  entry_id: string;
  position: number;
};

type ReportsRow = {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  created_at: string;
};

type Table<Row, Required extends keyof Row, Relationships> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: Relationships;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfilesRow, 'id', []>;
      journal_notes: Table<{entry_id:string;body:string}, 'entry_id'|'body', []>;
      monthly_goals: Table<{user_id:string;month:string;target:number}, 'month'|'target', []>;
      titles: Table<TitlesRow, 'source' | 'source_kind' | 'external_id' | 'media_type' | 'name', []>;
      entries: Table<EntriesRow, 'title_id', [{ foreignKeyName: 'entries_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'entries_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] }]>;
      lists: Table<ListsRow, 'name' | 'slug', [{ foreignKeyName: 'lists_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]>;
      list_items: Table<ListItemsRow, 'list_id' | 'entry_id', [{ foreignKeyName: 'list_items_list_id_fkey'; columns: ['list_id']; isOneToOne: false; referencedRelation: 'lists'; referencedColumns: ['id'] }, { foreignKeyName: 'list_items_entry_id_fkey'; columns: ['entry_id']; isOneToOne: false; referencedRelation: 'entries'; referencedColumns: ['id'] }]>;
      reports: Table<ReportsRow, 'reported_user_id' | 'reason', [{ foreignKeyName: 'reports_reporter_id_fkey'; columns: ['reporter_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'reports_reported_user_id_fkey'; columns: ['reported_user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]>;
    };
    Views: Record<never, never>;
    Functions: {
      consume_rate_limit: { Args: { p_scope: string; p_key: string }; Returns: boolean };
      consume_auth_attempt: { Args: { p_scope: string; p_key: string }; Returns: boolean };
      advance_episode_progress: { Args: { p_entry: string; p_season?: number }; Returns: boolean };
      place_list_item: { Args: { p_list: string; p_entry: string; p_before?: string }; Returns: boolean };
    };
    Enums: { media_type: MediaType; watch_status: WatchStatus };
    CompositeTypes: Record<never, never>;
  };
};
