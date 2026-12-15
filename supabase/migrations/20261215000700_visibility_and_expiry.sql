alter table public.profiles add constraint profiles_reserved_username_check check (
  lower(username::text) not in ('biblibox','admin','api','about','login','signup','settings','title','u','lists','stats','search','home')
);

-- Stop exposing stale provider metadata even when a refresh is delayed.
drop policy titles_read on public.titles;
create policy titles_read on public.titles for select
  using (fetched_at >= now() - interval '6 months');

create index titles_fetched_at_idx on public.titles (fetched_at);
create index rate_limits_bucket_idx on private.rate_limits (bucket);
