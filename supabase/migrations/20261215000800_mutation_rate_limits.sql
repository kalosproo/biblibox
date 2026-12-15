create function private.limit_collection_mutation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  scope_name text := case when tg_table_name = 'reports' then 'db-report' else 'db-write' end;
  max_hits integer := case when tg_table_name = 'reports' then 3 else 100 end;
  current_bucket bigint := floor(extract(epoch from now()) / 60);
  request_count integer;
begin
  if actor is null or current_setting('role', true) <> 'authenticated' then
    return null;
  end if;
  insert into private.rate_limits as limits (scope, key, bucket, hits)
  values (scope_name, actor::text, current_bucket, 1)
  on conflict (scope, key, bucket) do update set hits = least(limits.hits + 1, max_hits + 1)
  returning hits into request_count;
  if request_count > max_hits then
    raise exception using errcode = 'P0001', message = 'Collection rate limit exceeded';
  end if;
  if random() < 0.01 then
    delete from private.rate_limits where bucket < current_bucket - 2;
  end if;
  return null;
end;
$$;

revoke all on function private.limit_collection_mutation() from public, anon, authenticated;

create trigger entries_rate_limit after insert or update or delete on public.entries
for each statement execute function private.limit_collection_mutation();
create trigger lists_rate_limit after insert or update or delete on public.lists
for each statement execute function private.limit_collection_mutation();
create trigger list_items_rate_limit after insert or update or delete on public.list_items
for each statement execute function private.limit_collection_mutation();
create trigger profiles_rate_limit after update on public.profiles
for each statement execute function private.limit_collection_mutation();
create trigger reports_rate_limit after insert on public.reports
for each row execute function private.limit_collection_mutation();
