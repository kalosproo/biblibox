alter function public.consume_rate_limit(text, text) rename to consume_application_rate_limit;
revoke execute on function public.consume_application_rate_limit(text, text) from anon, authenticated;

create function public.consume_rate_limit(p_scope text, p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  current_bucket bigint := floor(extract(epoch from now()) / 60);
  request_count integer;
begin
  if p_scope <> 'anilist' then
    return public.consume_application_rate_limit(p_scope, p_key);
  end if;
  insert into private.rate_limits as limits (scope, key, bucket, hits)
  values ('anilist', 'shared', current_bucket, 1)
  on conflict (scope, key, bucket) do update set hits = least(limits.hits + 1, 31)
  returning hits into request_count;
  return request_count <= 30;
end;
$$;
revoke all on function public.consume_rate_limit(text, text) from public;
grant execute on function public.consume_rate_limit(text, text) to anon, authenticated;
