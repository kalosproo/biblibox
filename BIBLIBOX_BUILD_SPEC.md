# BIBLIBOX: Build Specification for Codex

A cinephile home for movies, anime and series. Each user keeps a collection and shares it with one link.
The app name is "Biblibox". Keep it in one constant (`lib/brand.ts`).

## 0. How you (the agent) must work

- Build everything below in one run, phase by phase (section 12). Do not stop between phases for approval.
- Commit after each phase. Run `lint`, `typecheck`, `test` and `build` before each commit and fix all failures.
- If a secret is missing, still write the code, document it in `.env.example`, and list the manual step in `README.md`.
- Use the latest patched stable releases. Check official docs before using any API, do not rely on memory.
- Next.js has a security release scheduled for 15 December 2026. Install the patched 16.5.x or later.
- No placeholder buttons, lorem ipsum, fake statistics or TODO stubs in the finished app.
- Never claim something works unless you ran it. End with a report: done, tested, not tested, manual steps.

## 1. Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript strict |
| Styling | Tailwind CSS, CSS variables for theme |
| Motion | Motion (Framer Motion), CSS view transitions where supported |
| Backend | Next.js Server Actions and Route Handlers |
| Database, Auth, Storage | Supabase (Postgres, Auth, Storage, RLS) |
| Validation | Zod on every server input |
| Data | TMDB API (AniList adapter, disabled by default) |
| Images | next/image; sharp-based palette extraction on the server |
| Share images | next/og `ImageResponse` |
| Tests | Vitest, Playwright |
| Hosting | Vercel |

## 2. Architecture

```
Browser
  |  pages, server actions
  v
Next.js on Vercel
  ├─ proxy.ts ............ refreshes the Supabase session
  ├─ Server Components ... read data as the current user (RLS applies)
  ├─ Server Actions ...... validate, authorise, write
  ├─ Route Handlers ...... search, OG images, cron, auth callback
  └─ lib/providers ....... TMDB | AniList (server only)
          |                          |
          v                          v
      Supabase                  External APIs
  (Auth, Postgres, Storage)
```

Rules:
- The browser never calls TMDB or AniList APIs directly and never sees a secret.
- The secret key is used only in server-only modules, for the title cache, account deletion and cron.
- Every user-owned read and write goes through the user's session, so RLS is enforced.

```
app/
  (marketing)/page.tsx
  (auth)/login, signup, reset-password, auth/callback, auth/confirm
  onboarding/
  (app)/home, search, library, lists, lists/[id], stats, settings
  u/[username]/, u/[username]/lists/[slug], u/[username]/stats
  title/[kind]/[id]/
  api/search, api/og/*, api/cron/refresh-titles
  about/            (credits and attribution)
components/  lib/{supabase,providers,validation,stats}  supabase/migrations  tests/
```

## 3. Authentication (Supabase)

- Use `@supabase/ssr` with cookie sessions: a browser client, a server client and `proxy.ts`.
- Use publishable and secret keys (`sb_publishable_`, `sb_secret_`), not the legacy anon and service_role keys.
- Protect pages with `supabase.auth.getClaims()`. Never trust `getSession()` on the server.
- Methods: Google OAuth (primary) and email + password with email confirmation and password reset.
- First login goes to onboarding: choose username (3-20 characters, a-z, 0-9, underscore), display name, avatar.
- Block reserved usernames: biblibox, admin, api, about, login, signup, settings, title, u, lists, stats, search, home.
- Settings: edit profile, public/private toggle, export my data (JSON and CSV), delete account.
- Validate redirect URLs against an allowlist (no open redirects).

## 4. Database

Create as the first migration in `supabase/migrations`. Generate TypeScript types from it.

```sql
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
```

Storage: bucket `avatars`, public read, each user writes only inside a folder named with their user id. Accept JPEG, PNG and WebP up to 2 MB.

## 5. Backend operations

Every action: validate with Zod, check the session, write through the user client, return a typed result, revalidate affected pages.

| Area | Operations |
|---|---|
| Titles | search, getOrCacheTitle |
| Entries | add, updateStatus, rate, review, favorite, setPrivacy, incrementEpisode, markSeasonDone, remove |
| Lists | create, rename, delete, addItem, removeItem, reorder |
| Profile | update, uploadAvatar, export, deleteAccount |
| Safety | reportProfile |

- The client sends only `source`, `source_kind` and `external_id`. The server fetches title details itself. Never accept title metadata from the client.
- `incrementEpisode` sets status to watching on the first episode and completed on the last.
- Rate limit search, sign-up related actions, writes and reports with a store that works across serverless instances.

## 6. Title data

Define one `MediaProvider` interface: `search(query, type)`, `getDetails(kind, id)`.

**TMDB (default, all three types)**
- Server-only read access token.
- Anime = Animation genre with Japanese original language, for both movies and TV. Let the user override the type, stored per entry if it differs.
- Add a nullable `type_override media_type` column to `entries` in a second migration for this.
- Cache titles in Postgres. Refresh or delete anything older than 6 months (TMDB's caching limit) with a daily Vercel cron protected by `CRON_SECRET`.
- `/about` and the footer show the TMDB logo (less prominent than ours) and: "This product uses the TMDB API but is not endorsed or certified by TMDB."
- Exclude adult titles from search.

**AniList (built, switched off)**
- Flag `ANILIST_ENABLED=false`.
- AniList terms bar use in competing anime list or tracker services unless authorised. Enable only after written permission.
- When enabled: `isAdult: false`, handle HTTP 429 with `Retry-After`, assume 30 requests per minute, no bulk collection.

## 7. Features and pages

1. **Landing**: full-screen rotating backdrops, one-line pitch, "Start your collection", sample shelf.
2. **Home**: Now Watching with one-tap +1 episode, recently added, favourites, a "tonight's pick" random choice from planned titles.
3. **Search**: instant results, keyboard friendly, `Cmd/Ctrl+K` palette, add with status in one step.
4. **Title page**: backdrop hero, ambient colour, synopsis, seasons, your rating, review, progress, add to list.
5. **Library**: poster grid and compact list; filter by type, status, genre, year, rating; sort; search within.
6. **Lists**: custom shelves with drag to reorder, plus keyboard reorder.
7. **Stats**: hours watched (estimated, label it), counts by type and status, top genres, rating spread, by release decade, finished per month.
8. **Public profile** `/u/username`: hero from a favourite title, top 4 favourites, now watching, shelves, stats. Read only, no login needed.
9. **Sharing**: copy link, native share sheet, QR code, and generated cards (profile, title, top 4, year in review) in 1200x630 and 1080x1920.
10. **Import and export**: CSV import with a matching review screen; JSON and CSV export.
11. **PWA**: installable, app icon, offline fallback page.

Private entries and private profiles must never appear in public pages, share images, stats, metadata or caches.

## 8. Design direction: "Immersive Theatre"

The site should feel like the lights going down. Artwork is the colour; the interface stays quiet.

- **Base**: ink black `#08080A`, raised surface `#121215`, warm bone text `#EDE6D9`, muted `#9A948A`.
- **Ambient colour**: extract one dominant and one dark tone from each poster, store in `titles.palette`, use as a soft radial glow behind the hero. Cross-fade between titles. Keep text contrast at WCAG AA.
- **Type**: Fraunces for titles, DM Sans for interface, JetBrains Mono for years, runtimes and counts.
- **Hero**: full-bleed backdrop, slow 20-second push-in, gradient fade into the page.
- **Shelves**: horizontal poster rails with scroll snap; posters lift and catch a little light on hover.
- **Transitions**: poster expands into the title page. Short fades elsewhere, 150-400 ms.
- **Details**: faint film grain on heroes only, thin hairline dividers, credits-style metadata layout.
- **Avoid**: neon gradients, glassmorphism everywhere, emoji icons, generic dashboard cards.
- **States**: designed loading skeletons, empty states and error states on every screen.

## 9. Security and quality

- RLS tests: user A cannot read B's private entries or lists, or change anything of B's.
- Render reviews as plain text. Hide spoiler reviews behind a tap.
- Set security headers and a Content Security Policy.
- Accessibility: keyboard use, visible focus, alt text, `prefers-reduced-motion` stops all parallax and push-ins.
- Performance on mobile: LCP under 2.5 s, CLS under 0.1, lazy-load rails.
- Responsive from 360 px wide. Design mobile first with a bottom navigation bar.
- Dynamic metadata and OG tags for public pages; private pages are `noindex`.
- Add `/privacy` and `/terms` pages in plain language.

## 10. Environment variables

```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
TMDB_READ_ACCESS_TOKEN=
CRON_SECRET=
ANILIST_ENABLED=false
```

## 11. Manual steps (write these into README.md)

1. Create a Supabase project, apply migrations, copy the keys.
2. Configure the Google OAuth client and add site and redirect URLs in Supabase.
3. Connect custom SMTP. Supabase's built-in email is for testing only and will not serve public sign-ups.
4. Get a TMDB API read access token (non-commercial use).
5. Add variables in Vercel and deploy.
6. Test posters and search on Indian mobile networks.

## 12. Build phases

1. Project setup, theme tokens, layout, CI scripts.
2. Migrations, RLS, generated types, RLS tests.
3. Auth, onboarding, settings.
4. TMDB provider, title cache, search, title page.
5. Entries, progress, ratings, reviews, library.
6. Lists and home.
7. Public profiles, share cards, QR.
8. Stats, import, export.
9. Motion, ambient colour, PWA, accessibility, performance.
10. Security review, Playwright tests, README, final report.

## 13. Definition of done

- A new user can sign up, pick a username, add a movie, a series and an anime, track episodes, make a shelf and share a link.
- A logged-out visitor sees only public content.
- `lint`, `typecheck`, `test` and `build` pass.
- Every page works at 360 px and 1440 px.
