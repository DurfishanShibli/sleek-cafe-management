import type { SupabaseClient } from '@supabase/supabase-js';

export const MAX_NICKNAME = 24;

export type ActiveSession = { id: string; nickname: string; started_at: string };
export type Station = { id: string; code: string; session: ActiveSession | null };

export type PlayerSession = ActiveSession & { ended_at: string | null; station: { code: string } };

export async function fetchStations(client: SupabaseClient): Promise<Station[]> {
  const { data, error } = await client
    .from('stations')
    .select('id, code, sessions(id, nickname, started_at)')
    .is('sessions.ended_at', null)
    .order('code');
  if (error) throw error;
  return data.map(({ id, code, sessions }) => ({ id, code, session: sessions[0] ?? null }));
}

/** The player's running session, or else the last one they played on this device. */
export async function fetchPlayerSession(
  client: SupabaseClient,
  playerId: string,
  lastId: string | null,
): Promise<PlayerSession | null> {
  const sessions = () =>
    client.from('sessions').select('id, nickname, started_at, ended_at, station:stations(code)');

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
  const { error } = await client.rpc('end_session', { p_session_id: sessionId });
  if (error) throw error;
}
