create function public.advance_episode_progress(p_entry uuid, p_season integer default null)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  item public.entries%rowtype;
  details public.titles%rowtype;
  new_total integer;
  season_item jsonb;
  current_number integer := 1;
  current_count integer;
  season_episodes integer := 0;
  running_total integer := 0;
begin
  select * into item from public.entries where id = p_entry and user_id = (select auth.uid()) for update;
  if not found then return false; end if;
  select * into details from public.titles where id = item.title_id;
  if details.source_kind = 'movie' then return false; end if;

  if p_season is null then
    new_total := item.episodes_watched + 1;
  else
    new_total := 0;
    for season_item in select value from jsonb_array_elements(coalesce(details.seasons, '[]')) order by (value->>'season_number')::integer loop
      current_number := (season_item->>'season_number')::integer;
      if current_number between 1 and p_season then
        new_total := new_total + (season_item->>'episode_count')::integer;
      end if;
      if current_number = p_season then season_episodes := (season_item->>'episode_count')::integer; end if;
    end loop;
    if season_episodes < 1 then return false; end if;
    new_total := greatest(new_total, item.episodes_watched);
  end if;

  if details.episode_count > 0 then new_total := least(new_total, details.episode_count); end if;
  if new_total <= item.episodes_watched then return true; end if;
  current_number := 1;
  current_count := new_total;
  for season_item in select value from jsonb_array_elements(coalesce(details.seasons, '[]')) where (value->>'season_number')::integer > 0 order by (value->>'season_number')::integer loop
    current_number := (season_item->>'season_number')::integer;
    current_count := new_total - running_total;
    running_total := running_total + (season_item->>'episode_count')::integer;
    exit when new_total <= running_total;
  end loop;

  update public.entries set
    episodes_watched = new_total, current_season = current_number, current_episode = current_count,
    status = case when details.episode_count > 0 and new_total >= details.episode_count then 'completed'::public.watch_status else 'watching'::public.watch_status end,
    started_on = coalesce(started_on, current_date),
    finished_on = case when details.episode_count > 0 and new_total >= details.episode_count then coalesce(finished_on, current_date) else null end
  where id = item.id;
  return true;
end;
$$;
revoke all on function public.advance_episode_progress(uuid, integer) from public, anon;
grant execute on function public.advance_episode_progress(uuid, integer) to authenticated;
