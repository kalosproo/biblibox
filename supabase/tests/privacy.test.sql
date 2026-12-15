begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');
update profiles set username = 'viewer' where id = '00000000-0000-4000-8000-000000000001';
update profiles set username = 'owner' where id = '00000000-0000-4000-8000-000000000002';
insert into titles (id, source, source_kind, external_id, media_type, name) values
  ('10000000-0000-4000-8000-000000000001', 'tmdb', 'movie', 1, 'movie', 'First'),
  ('10000000-0000-4000-8000-000000000002', 'tmdb', 'movie', 2, 'movie', 'Second');
insert into entries (id, user_id, title_id, is_private) values
  ('20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', true),
  ('20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', false);
insert into lists (id, user_id, name, slug, is_public) values
  ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Private', 'private', false),
  ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Public', 'public', true);
insert into list_items (list_id, entry_id) values
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
select is((select count(*) from entries where is_private), 0::bigint, 'other user cannot see private entries');
select is((select count(*) from lists where not is_public), 0::bigint, 'other user cannot see private lists');
select is((select count(*) from list_items), 1::bigint, 'public lists hide private entries');
with changed as (update entries set rating = 10 returning id) select is((select count(*) from changed), 0::bigint, 'other user cannot update entries');
with changed as (delete from lists returning id) select is((select count(*) from changed), 0::bigint, 'other user cannot delete lists');
with changed as (update profiles set display_name = 'Changed' where username = 'owner' returning id) select is((select count(*) from changed), 0::bigint, 'other user cannot edit profile');
select throws_ok(
  $$update profiles set is_hidden = true where username = 'viewer'$$,
  '42501', 'permission denied for table profiles', 'users cannot set moderation flags'
);

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
select is((select count(*) from entries), 2::bigint, 'owner sees private entries');
select is((select count(*) from lists), 2::bigint, 'owner sees private lists');
update profiles set is_public = false where username = 'owner';
reset role;
set local role anon;
set local request.jwt.claim.sub = '';
select is(
  (select count(*) from entries) + (select count(*) from lists) + (select count(*) from profiles where username = 'owner'),
  0::bigint, 'anonymous visitors see no content from a private profile'
);

select * from finish();
rollback;
