-- Staff can add stations and set an hourly rate for each one.
-- Rates are whole rupees. 0 means no charge.

alter table public.stations
  add column hourly_rate integer not null default 0 check (hourly_rate between 0 and 100000);

-- Each session keeps the rate it started with, so later changes never alter past totals.
alter table public.sessions
  add column hourly_rate integer not null default 0 check (hourly_rate >= 0);
alter table public.sessions alter column hourly_rate drop default;

create index sessions_recently_ended on public.sessions (ended_at desc) where ended_at is not null;

create or replace function public.start_session(p_station_code text, p_nickname text)
returns public.sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_player uuid := case when private.is_staff() then null else auth.uid() end;
  v_nickname text := btrim(p_nickname);
  v_station public.stations;
  v_session public.sessions;
  v_constraint text;
begin
  if v_caller is null then
    raise exception 'NOT_SIGNED_IN' using errcode = '42501';
  end if;

  if v_nickname is null or char_length(v_nickname) not between 1 and 24 then
    raise exception 'INVALID_NICKNAME' using errcode = '22023';
  end if;

  -- The lock makes a rate change at this moment wait, and then see this session.
  select * into v_station
  from public.stations
  where code = upper(btrim(p_station_code))
  for share;

  if not found then
    raise exception 'STATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- A repeated scan by the same player returns the session they already have.
  select * into v_session
  from public.sessions
  where station_id = v_station.id and player_id = v_player and ended_at is null;

  if found then
    return v_session;
  end if;

  insert into public.sessions (station_id, player_id, nickname, hourly_rate)
  values (v_station.id, v_player, v_nickname, v_station.hourly_rate)
  returning * into v_session;

  return v_session;
exception
  -- The unique indexes decide the winner when two people start at once.
  when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'one_active_session_per_player' then
      raise exception 'ALREADY_PLAYING' using errcode = '23505';
    end if;
    raise exception 'STATION_OCCUPIED' using errcode = '23505';
end;
$$;

create function public.add_station(p_code text, p_hourly_rate integer)
returns public.stations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(btrim(p_code));
  v_station public.stations;
begin
  if not private.is_staff() then
    raise exception 'NOT_STAFF' using errcode = '42501';
  end if;

  if v_code is null or v_code !~ '^[A-Z0-9][A-Z0-9-]{0,11}$' then
    raise exception 'INVALID_STATION_CODE' using errcode = '22023';
  end if;

  if p_hourly_rate is null or p_hourly_rate not between 0 and 100000 then
    raise exception 'INVALID_RATE' using errcode = '22023';
  end if;

  insert into public.stations (code, hourly_rate)
  values (v_code, p_hourly_rate)
  returning * into v_station;

  return v_station;
exception
  when unique_violation then
    raise exception 'STATION_EXISTS' using errcode = '23505';
end;
$$;

create function public.set_station_rate(p_station_id uuid, p_hourly_rate integer)
returns public.stations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_station public.stations;
begin
  if not private.is_staff() then
    raise exception 'NOT_STAFF' using errcode = '42501';
  end if;

  if p_hourly_rate is null or p_hourly_rate not between 0 and 100000 then
    raise exception 'INVALID_RATE' using errcode = '22023';
  end if;

  -- Lock first and check second. A session that is starting right now finishes before the check.
  perform 1 from public.stations where id = p_station_id for update;
  if not found then
    raise exception 'STATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.sessions where station_id = p_station_id and ended_at is null) then
    raise exception 'RATE_LOCKED' using errcode = '55006';
  end if;

  update public.stations
  set hourly_rate = p_hourly_rate
  where id = p_station_id
  returning * into v_station;

  return v_station;
end;
$$;

revoke all on function public.add_station(text, integer) from public, anon;
revoke all on function public.set_station_rate(uuid, integer) from public, anon;
grant execute on function public.add_station(text, integer) to authenticated;
grant execute on function public.set_station_rate(uuid, integer) to authenticated;

-- New stations and rates show up live on every staff device.
alter publication supabase_realtime add table public.stations;
