create schema if not exists private;
create table private.rate_limits (
  scope text not null,
  key text not null,
  bucket bigint not null,
  hits integer not null,
  primary key (scope, key, bucket)
);

create function public.consume_rate_limit(p_scope text, p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  max_hits integer;
  current_bucket bigint := floor(extract(epoch from now()) / 60);
  request_count integer;
begin
  max_hits := case p_scope when 'auth' then 6 when 'write' then 50 when 'search' then 40 when 'report' then 3 else 0 end;
  if max_hits = 0 or p_key is null or p_key !~ '^[a-f0-9]{64}$' then
    return false;
  end if;
  insert into private.rate_limits as limits (scope, key, bucket, hits)
  values (p_scope, p_key, current_bucket, 1)
  on conflict (scope, key, bucket) do update set hits = least(limits.hits + 1, max_hits + 1)
  returning hits into request_count;
  if random() < 0.01 then
    delete from private.rate_limits where bucket < current_bucket - 2;
  end if;
  return request_count <= max_hits;
end;
$$;

revoke all on function public.consume_rate_limit(text, text) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text) to anon, authenticated;
