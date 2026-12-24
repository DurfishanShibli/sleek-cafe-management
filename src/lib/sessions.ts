import type { SupabaseClient } from '@supabase/supabase-js';

export const MAX_NICKNAME = 24;

export type ActiveSession = { id: string; nickname: string; started_at: string };
export type Station = { id: string; code: string; session: ActiveSession | null };

export async function fetchStations(client: SupabaseClient): Promise<Station[]> {
  const { data, error } = await client
    .from('stations')
    .select('id, code, sessions(id, nickname, started_at)')
    .is('sessions.ended_at', null)
    .order('code');
  if (error) throw error;
  return data.map(({ id, code, sessions }) => ({ id, code, session: sessions[0] ?? null }));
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
