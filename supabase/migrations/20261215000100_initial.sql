create extension if not exists citext;

create type media_type as enum ('movie','series','anime');
create type watch_status as enum ('planned','watching','completed','paused','dropped');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext unique check (username::text ~ '^[a-zA-Z0-9_]{3,20}$'),
  display_name text check (char_length(display_name) <= 50),
  bio text check (char_length(bio) <= 280),
  avatar_path text,
  is_public boolean not null default true,
  is_hidden boolean not null default false,  -- moderation, admin only
  created_at timestamptz not null default now()
);

create table public.titles (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('tmdb','anilist')),
  source_kind text not null check (source_kind in ('movie','tv','anime')),
  external_id integer not null,
  media_type media_type not null,
  name text not null,
  original_name text,
  overview text,
  poster_path text,
  backdrop_path text,
  release_date date,
  genres text[] not null default '{}',
  runtime_minutes integer,
  episode_count integer,
  seasons jsonb,
  palette jsonb,
  fetched_at timestamptz not null default now(),
  unique (source, source_kind, external_id)
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title_id uuid not null references public.titles(id),
  status watch_status not null default 'planned',
  rating numeric(3,1) check (rating between 0.5 and 10),
  review text check (char_length(review) <= 4000),
  has_spoilers boolean not null default false,
  is_favorite boolean not null default false,
  is_private boolean not null default false,
  current_season integer check (current_season >= 0),
  current_episode integer check (current_episode >= 0),
  episodes_watched integer not null default 0 check (episodes_watched >= 0),
  rewatch_count integer not null default 0 check (rewatch_count >= 0),
  started_on date,
  finished_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, title_id)
);

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  slug text not null check (slug ~ '^[a-z0-9-]{1,80}$'),
  description text check (char_length(description) <= 500),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, slug)
);

create table public.list_items (
  list_id uuid not null references public.lists(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  position integer not null default 0,
  primary key (list_id, entry_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  created_at timestamptz not null default now()
);

create index entries_user_status_idx on public.entries (user_id, status);
create index entries_user_updated_idx on public.entries (user_id, updated_at desc);
create index list_items_entry_idx on public.list_items (entry_id);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create trigger entries_touch before update on public.entries
for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.titles enable row level security;
alter table public.entries enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.reports enable row level security;

revoke all on public.profiles, public.titles, public.entries,
  public.lists, public.list_items, public.reports from anon, authenticated;

grant select on public.profiles, public.titles, public.entries,
  public.lists, public.list_items to anon, authenticated;
grant update (username, display_name, bio, avatar_path, is_public)
  on public.profiles to authenticated;
grant insert, update, delete on public.entries, public.lists, public.list_items to authenticated;
grant insert on public.reports to authenticated;
grant all on public.profiles, public.titles, public.entries,
  public.lists, public.list_items, public.reports to service_role;

create policy profiles_read on public.profiles for select
  using ((is_public and not is_hidden) or id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy titles_read on public.titles for select using (true);

create policy entries_read on public.entries for select
  using (user_id = (select auth.uid()) or (not is_private and exists (
    select 1 from public.profiles p
    where p.id = entries.user_id and p.is_public and not p.is_hidden)));
create policy entries_write on public.entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy lists_read on public.lists for select
  using (user_id = (select auth.uid()) or (is_public and exists (
    select 1 from public.profiles p
    where p.id = lists.user_id and p.is_public and not p.is_hidden)));
create policy lists_write on public.lists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy list_items_read on public.list_items for select
  using (exists (select 1 from public.lists l where l.id = list_items.list_id)
     and exists (select 1 from public.entries e where e.id = list_items.entry_id));
create policy list_items_write on public.list_items for all to authenticated
  using (exists (select 1 from public.lists l
    where l.id = list_items.list_id and l.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.lists l
      where l.id = list_items.list_id and l.user_id = (select auth.uid()))
    and exists (select 1 from public.entries e
      where e.id = list_items.entry_id and e.user_id = (select auth.uid())));

create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy avatar_owner_read on storage.objects for select to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatar_owner_insert on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatar_owner_update on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatar_owner_delete on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
