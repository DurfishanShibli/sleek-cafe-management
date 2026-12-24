-- Stations and play sessions for one café.
-- Clients can only read. All writes go through start_session and end_session.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.stations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code <> '' and code = upper(btrim(code)))
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations (id),
  -- Null for walk-ins started by staff.
  player_id uuid references auth.users (id) on delete set null,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 24),
  started_at timestamptz not null default now(),
  ended_at timestamptz check (ended_at >= started_at)
);

create unique index one_active_session_per_station
on public.sessions (station_id) where ended_at is null;

create unique index one_active_session_per_player
on public.sessions (player_id) where ended_at is null and player_id is not null;

create index sessions_player_id on public.sessions (player_id);

-- The staff role lives in app_metadata, which users cannot change themselves.
create function private.is_staff()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'staff';
$$;

revoke all on function private.is_staff() from public;
grant execute on function private.is_staff() to authenticated;

alter table public.stations enable row level security;
alter table public.sessions enable row level security;

revoke all on public.stations, public.sessions from anon, authenticated;
grant select on public.stations, public.sessions to authenticated;

create policy "Signed-in users can read stations"
on public.stations for select to authenticated
using (true);

create policy "Players read their own sessions and staff read all"
on public.sessions for select to authenticated
using (player_id = (select auth.uid()) or (select private.is_staff()));

create function public.start_session(p_station_code text, p_nickname text)
returns public.sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_player uuid := case when private.is_staff() then null else auth.uid() end;
  v_nickname text := btrim(p_nickname);
  v_station_id uuid;
  v_session public.sessions;
  v_constraint text;
begin
  if v_caller is null then
    raise exception 'NOT_SIGNED_IN' using errcode = '42501';
  end if;

  if v_nickname is null or char_length(v_nickname) not between 1 and 24 then
    raise exception 'INVALID_NICKNAME' using errcode = '22023';
  end if;

  select id into v_station_id
  from public.stations
  where code = upper(btrim(p_station_code));

  if v_station_id is null then
    raise exception 'STATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- A repeated scan by the same player returns the session they already have.
  select * into v_session
  from public.sessions
  where station_id = v_station_id and player_id = v_player and ended_at is null;

  if found then
    return v_session;
  end if;

  insert into public.sessions (station_id, player_id, nickname)
  values (v_station_id, v_player, v_nickname)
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

create function public.end_session(p_session_id uuid)
returns public.sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_staff boolean := private.is_staff();
  v_session public.sessions;
begin
  if v_caller is null then
    raise exception 'NOT_SIGNED_IN' using errcode = '42501';
  end if;

  update public.sessions
  set ended_at = now()
  where id = p_session_id
    and ended_at is null
    and (v_staff or player_id = v_caller)
  returning * into v_session;

  if found then
    return v_session;
  end if;

  -- Already ended: a repeated tap gets the same result and changes nothing.
  select * into v_session
  from public.sessions
  where id = p_session_id and (v_staff or player_id = v_caller);

  if not found then
    raise exception 'SESSION_NOT_FOUND' using errcode = 'P0002';
  end if;

  return v_session;
end;
$$;

revoke all on function public.start_session(text, text) from public, anon;
revoke all on function public.end_session(uuid) from public, anon;
grant execute on function public.start_session(text, text) to authenticated;
grant execute on function public.end_session(uuid) to authenticated;

alter publication supabase_realtime add table public.sessions;
