create table public.journal_notes (
  entry_id uuid primary key references public.entries(id) on delete cascade,
  body text not null check (char_length(body) <= 4000)
);
alter table public.journal_notes enable row level security;
revoke all on public.journal_notes from public, anon, authenticated;
grant select, insert, update, delete on public.journal_notes to authenticated;
create policy own_notes on public.journal_notes for all to authenticated
using (exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid())))
with check (exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid())));

create table public.monthly_goals (
  user_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  month date not null check (extract(day from month) = 1),
  target integer not null check (target between 1 and 999),
  primary key (user_id,month)
);
alter table public.monthly_goals enable row level security;
revoke all on public.monthly_goals from public, anon, authenticated;
grant select, insert, update, delete on public.monthly_goals to authenticated;
create policy own_goals on public.monthly_goals for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
