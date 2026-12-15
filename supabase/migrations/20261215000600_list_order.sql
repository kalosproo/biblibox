create function public.place_list_item(p_list uuid, p_entry uuid, p_before uuid default null)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  ids uuid[];
  target_index integer;
begin
  perform id from public.lists where id = p_list and user_id = (select auth.uid()) for update;
  if not found then return false; end if;
  if not exists (select 1 from public.entries where id = p_entry and user_id = (select auth.uid())) then
    return false;
  end if;
  select coalesce(array_agg(entry_id order by position, entry_id), '{}'::uuid[]) into ids
    from public.list_items where list_id = p_list and entry_id <> p_entry;
  if p_before is null then
    ids := array_append(ids, p_entry);
  else
    target_index := array_position(ids, p_before);
    if target_index is null then return false; end if;
    ids := ids[:target_index - 1] || array[p_entry] || ids[target_index:];
  end if;
  insert into public.list_items (list_id, entry_id, position)
  select p_list, item, ordinality::integer from unnest(ids) with ordinality as ordering(item, ordinality)
  on conflict (list_id, entry_id) do update set position = excluded.position;
  return true;
end;
$$;
revoke all on function public.place_list_item(uuid, uuid, uuid) from public, anon;
grant execute on function public.place_list_item(uuid, uuid, uuid) to authenticated;
