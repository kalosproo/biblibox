create table private.auth_attempts (
  scope text not null,
  key text not null,
  hits integer not null,
  reset_at timestamptz not null,
  primary key (scope, key)
);

create index auth_attempts_reset_idx on private.auth_attempts (reset_at);

create function public.consume_auth_attempt(p_scope text, p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  cap integer := case p_scope when 'network' then 30 when 'account' then 8 when 'confirm' then 30 else 0 end;
  current_timepoint timestamptz := statement_timestamp();
  attempts integer;
begin
  if cap = 0 or p_key is null or p_key !~ '^[a-f0-9]{64}$' then return false; end if;

  insert into private.auth_attempts as counters (scope, key, hits, reset_at)
  values (p_scope, p_key, 1, current_timepoint + interval '15 minutes')
  on conflict (scope, key) do update set
    hits = case when counters.reset_at <= current_timepoint then 1 else least(counters.hits + 1, cap + 1) end,
    reset_at = case when counters.reset_at <= current_timepoint then excluded.reset_at else counters.reset_at end
  returning hits into attempts;

  if random() < 0.01 then
    delete from private.auth_attempts where reset_at < current_timepoint - interval '1 hour';
  end if;

  return attempts <= cap;
end;
$$;

revoke all on function public.consume_auth_attempt(text, text) from public, anon, authenticated;
grant execute on function public.consume_auth_attempt(text, text) to anon, authenticated;
