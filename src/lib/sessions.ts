import type { SupabaseClient } from '@supabase/supabase-js';

export const MAX_NICKNAME = 24;

export type ActiveSession = {
  id: string;
  nickname: string;
  started_at: string;
  hourly_rate: number;
};
export type Station = {
  id: string;
  code: string;
  hourly_rate: number;
  session: ActiveSession | null;
};

export type PlayerSession = ActiveSession & { ended_at: string | null; station: { code: string } };
export type EndedSession = PlayerSession & { ended_at: string };

const SESSION_FIELDS =
  'id, nickname, started_at, ended_at, hourly_rate, station:stations(code)';

export async function fetchStations(client: SupabaseClient): Promise<Station[]> {
  const { data, error } = await client
    .from('stations')
    .select('id, code, hourly_rate, sessions(id, nickname, started_at, hourly_rate)')
    .is('sessions.ended_at', null)
    .order('code');
  if (error) throw error;
  return data.map(({ sessions, ...station }) => ({ ...station, session: sessions[0] ?? null }));
}

export async function fetchRecentSessions(client: SupabaseClient): Promise<EndedSession[]> {
  const { data, error } = await client
    .from('sessions')
    .select(SESSION_FIELDS)
    .not('ended_at', 'is', null)
    .order('ended_at', { ascending: false })
    .limit(5)
    .overrideTypes<EndedSession[], { merge: false }>();
  if (error) throw error;
  return data;
}

export async function addStation(client: SupabaseClient, code: string, hourlyRate: number) {
  const { error } = await client.rpc('add_station', { p_code: code, p_hourly_rate: hourlyRate });
  if (error) throw error;
}

export async function setStationRate(client: SupabaseClient, stationId: string, hourlyRate: number) {
  const { error } = await client.rpc('set_station_rate', {
    p_station_id: stationId,
    p_hourly_rate: hourlyRate,
  });
  if (error) throw error;
}

/** Suggests the name after the highest numbered station, such as PS5-05 after PS5-04. */
export function nextStationCode(codes: string[]) {
  let best = { prefix: 'PS5-', number: 0, digits: 2 };
  for (const code of codes) {
    const match = code.match(/^(.*?)(\d+)$/);
    if (match && Number(match[2]) > best.number) {
      best = { prefix: match[1], number: Number(match[2]), digits: match[2].length };
    }
  }
  return best.prefix + String(best.number + 1).padStart(best.digits, '0');
}

/** The player's running session, or else the last one they played on this device. */
export async function fetchPlayerSession(
  client: SupabaseClient,
  playerId: string,
  lastId: string | null,
): Promise<PlayerSession | null> {
  const sessions = () =>
    client.from('sessions').select(SESSION_FIELDS);

  const active = await sessions()
    .eq('player_id', playerId)
    .is('ended_at', null)
    .maybeSingle()
    .overrideTypes<PlayerSession, { merge: false }>();
  if (active.error) throw active.error;
  if (active.data || !lastId) return active.data;

  const last = await sessions()
    .eq('id', lastId)
    .maybeSingle()
    .overrideTypes<PlayerSession, { merge: false }>();
  if (last.error) throw last.error;
  return last.data;
}

export async function startSession(client: SupabaseClient, stationCode: string, nickname: string) {
  const { data, error } = await client.rpc('start_session', {
    p_station_code: stationCode,
    p_nickname: nickname,
  });
  if (error) throw error;
  return data.id as string;
}

export async function endSession(client: SupabaseClient, sessionId: string) {
  const { data, error } = await client.rpc('end_session', { p_session_id: sessionId });
  if (error) throw error;
  return data as Omit<EndedSession, 'station'>;
}
