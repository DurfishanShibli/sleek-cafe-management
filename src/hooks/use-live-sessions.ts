import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

let channelCount = 0;

/**
 * Calls onChange when the watched data changes, and again after every reconnect to catch up on
 * anything missed. Watches one session by ID, 'all' sessions and stations, or nothing. Returns
 * false while the connection is down.
 */
export function useLiveSessions(
  client: SupabaseClient,
  watch: string | null,
  onChange: () => void,
) {
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    if (!watch) return;
    let channel: RealtimeChannel | undefined;
    let stopped = false;

    function subscribe() {
      if (stopped) return;
      channelCount += 1;
      channel = client
        .channel(`sessions-${channelCount}`, {
          // Report SUBSCRIBED only once changes are streaming, so none fall between it and the refetch.
          config: { postgres_changes_options: { wait: true } },
        })
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'sessions',
            ...(watch !== 'all' && { filter: `id=eq.${watch}` }),
          },
          onChange,
        );
      if (watch === 'all') {
        channel.on('postgres_changes', { event: '*', schema: 'public', table: 'stations' }, onChange);
      }
      channel.subscribe((status) => {
        if (stopped) return;
        setConnected(status === 'SUBSCRIBED');
        if (status === 'SUBSCRIBED') onChange();
      });
    }

    // Join as the signed-in user, because the access rules decide which changes are sent.
    client.realtime.setAuth().then(subscribe, subscribe);

    return () => {
      stopped = true;
      if (channel) void client.removeChannel(channel);
    };
  }, [client, watch, onChange]);

  return connected;
}
