import { useCallback, useEffect, useRef, useState } from 'react';
import { messageFor } from '@/lib/errors';
import { endSession, fetchPlayerSession, type PlayerSession, startSession } from '@/lib/sessions';
import { playClient } from '@/lib/supabase';
import { useAppResume } from './use-app-resume';
import { useLiveSessions } from './use-live-sessions';

// Remembered so that a session ended by staff while the app was closed still shows its final time.
const LAST_SESSION_KEY = 'play-last-session';

async function loadSession() {
  const { data, error } = await playClient.auth.getSession();
  if (error) throw error;
  if (!data.session) return null;
  const lastId = localStorage.getItem(LAST_SESSION_KEY);
  const session = await fetchPlayerSession(playClient, data.session.user.id, lastId);
  if (session) localStorage.setItem(LAST_SESSION_KEY, session.id);
  return session;
}

/** The player's running or just-ended session. undefined while loading, null when there is none. */
export function usePlayerSession() {
  const [session, setSession] = useState<PlayerSession | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const refresh = useCallback(() => {
    const request = ++latest.current;
    // Ignore a slow reply that arrives after a newer one.
    const isLatest = () => request === latest.current;
    return loadSession().then(
      (result) => {
        if (!isLatest()) return;
        setSession(result);
        setError(null);
      },
      (e) => {
        if (isLatest()) setError(messageFor(e));
      },
    );
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);
  useAppResume(refresh);
  useLiveSessions(playClient, session && !session.ended_at ? session.id : null, refresh);

  // Like refresh, but lets the caller show the error. Both actions are safe to repeat.
  async function reload() {
    latest.current += 1;
    setSession(await loadSession());
    setError(null);
  }

  async function start(stationCode: string, nickname: string) {
    // Sign in only when someone actually plays, so opening the app creates no accounts.
    const { data, error: authError } = await playClient.auth.getSession();
    if (authError) throw authError;
    if (!data.session) {
      const { error: signInError } = await playClient.auth.signInAnonymously();
      if (signInError) throw signInError;
    }
    localStorage.setItem(LAST_SESSION_KEY, await startSession(playClient, stationCode, nickname));
    await reload();
  }

  async function end() {
    if (!session) return;
    await endSession(playClient, session.id);
    await reload();
  }

  function dismiss() {
    localStorage.removeItem(LAST_SESSION_KEY);
    setSession(null);
  }

  return { session, error, refresh, start, end, dismiss };
}
