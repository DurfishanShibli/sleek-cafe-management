import { useCallback, useEffect, useRef, useState } from 'react';
import { messageFor } from '@/lib/errors';
import { fetchStations, type Station } from '@/lib/sessions';
import { staffClient } from '@/lib/supabase';
import { useAppResume } from './use-app-resume';
import { useLiveSessions } from './use-live-sessions';

export function useStations() {
  const [stations, setStations] = useState<Station[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const refresh = useCallback(() => {
    const request = ++latest.current;
    // Ignore a slow reply that arrives after a newer one.
    const isLatest = () => request === latest.current;
    return fetchStations(staffClient).then(
      (result) => {
        if (!isLatest()) return;
        setStations(result);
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
  const connected = useLiveSessions(staffClient, 'all', refresh);

  return { stations, error, connected, refresh };
}
