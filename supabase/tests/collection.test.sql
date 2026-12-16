begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(11);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');
insert into titles (id, source, source_kind, external_id, media_type, name, episode_count, seasons) values
  ('10000000-0000-4000-8000-000000000001', 'tmdb', 'tv', 1, 'series', 'Two episodes', 2,
    '[{"season_number":1,"episode_count":2}]'),
  ('10000000-0000-4000-8000-000000000002', 'tmdb', 'tv', 2, 'series', 'Another series', 1, null);
insert into entries (id, user_id, title_id) values
  ('20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002');
insert into lists (id, user_id, name, slug) values
  ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Shelf', 'shelf');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
select is(advance_episode_progress('20000000-0000-4000-8000-000000000001'), false, 'only the owner can change progress');
select is(place_list_item('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001'), false, 'only the owner can change a shelf');

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
select ok(advance_episode_progress('20000000-0000-4000-8000-000000000001'), 'owner records first episode');
select is((select status::text from entries where id = '20000000-0000-4000-8000-000000000001'), 'watching', 'first episode starts watching');
select ok(advance_episode_progress('20000000-0000-4000-8000-000000000001', 1), 'owner finishes the season');
select is((select status::text from entries where id = '20000000-0000-4000-8000-000000000001'), 'completed', 'last episode completes the series');

select place_list_item('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001');
select ok(place_list_item('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001'), 'owner inserts before the first title');
select is(
  (select entry_id from list_items where position = 1),
  '20000000-0000-4000-8000-000000000002'::uuid,
  'chosen title is first'
);
insert into reports (reported_user_id, reason)
select '00000000-0000-4000-8000-000000000002'::uuid, 'Moderation test'
from generate_series(1, 3);
select throws_ok(
  $$insert into reports (reported_user_id, reason) values ('00000000-0000-4000-8000-000000000002', 'Moderation test')$$,
  'P0001', 'Collection rate limit exceeded', 'direct report inserts are rate limited'
);
insert into journal_notes(entry_id,body) values ('20000000-0000-4000-8000-000000000001','private thought');
insert into monthly_goals(month,target) values ('2026-12-01',4);
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
select is((select count(*)::int from journal_notes),0,'notes are private across accounts');
select is((select count(*)::int from monthly_goals),0,'goals are private across accounts');
select * from finish();
rollback;
