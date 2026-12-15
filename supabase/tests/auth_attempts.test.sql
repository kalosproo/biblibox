begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(5);

set local role anon;
select is(consume_auth_attempt('unknown', repeat('a', 64)), false, 'unknown scopes are denied');
select is(consume_auth_attempt('account', 'invalid'), false, 'malformed keys are denied');
select ok(bool_and(consume_auth_attempt('account', repeat('a', 64))), 'first eight account attempts are admitted')
from generate_series(1, 8);
select is(consume_auth_attempt('account', repeat('a', 64)), false, 'ninth account attempt is blocked');
select is(consume_auth_attempt('account', repeat('b', 64)), true, 'independent account remains available');

select * from finish();
rollback;
