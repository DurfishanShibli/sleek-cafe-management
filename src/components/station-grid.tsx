import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNow } from '@/hooks/use-now';
import { useStations } from '@/hooks/use-stations';
import { messageFor } from '@/lib/errors';
import { endSession, MAX_NICKNAME, startSession, type Station } from '@/lib/sessions';
import { staffClient } from '@/lib/supabase';
import { colors, space } from '@/theme';
import { StationCard } from './station-card';
import { Button, Dialog, ErrorText, Field } from './ui';

type Pending = { action: 'start' | 'end'; station: Station };

export function StationGrid() {
  const { stations, error, connected, refresh } = useStations();
  const now = useNow();
  const { width } = useWindowDimensions();
  const [pending, setPending] = useState<Pending | null>(null);
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const free = stations?.filter((station) => !station.session).length ?? 0;

  function open(action: Pending['action'], station: Station) {
    setNickname('');
    setActionError(null);
    setPending({ action, station });
  }

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    setActionError(null);
    try {
      // The session ID was fixed when the dialog opened, so this can't end the next player's game.
      if (pending.action === 'end') await endSession(staffClient, pending.station.session!.id);
      else await startSession(staffClient, pending.station.code, nickname);
      setPending(null);
    } catch (e) {
      setActionError(messageFor(e));
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>
            Stations
          </Text>
          {stations && (
            <Text style={styles.summary}>
              {free} of {stations.length} available
            </Text>
          )}
        </View>
        <Button
          title="Sign out"
          variant="secondary"
          onPress={() => void staffClient.auth.signOut({ scope: 'local' })}
        />
      </View>

      {!connected && !error && (
        <Text accessibilityRole="alert" style={styles.offline}>
          Connection lost. Reconnecting…
        </Text>
      )}
      <ErrorText>{error}</ErrorText>
      {error && <Button title="Try again" variant="secondary" onPress={refresh} />}
      {!stations && !error && <ActivityIndicator color={colors.free} style={styles.loading} />}

      <View style={styles.grid}>
        {stations?.map((station) => (
          <View key={station.id} style={{ width: `${100 / columns}%`, padding: space.sm }}>
            <StationCard
              station={station}
              now={now}
              onStart={() => open('start', station)}
              onEnd={() => open('end', station)}
            />
          </View>
        ))}
      </View>

      <Dialog
        visible={pending !== null}
        title={
          pending?.action === 'end'
            ? `End ${pending.station.session!.nickname}'s session?`
            : `Start ${pending?.station.code ?? ''}`
        }
        onClose={() => setPending(null)}
      >
        {pending?.action === 'end' ? (
          <Text style={styles.summary}>{pending.station.code} will be free for the next player.</Text>
        ) : (
          <Field
            label="Player nickname"
            value={nickname}
            onChangeText={setNickname}
            maxLength={MAX_NICKNAME}
            autoFocus
          />
        )}
        <ErrorText>{actionError}</ErrorText>
        <Button
          title={pending?.action === 'end' ? 'End session' : 'Start session'}
          variant={pending?.action === 'end' ? 'danger' : 'primary'}
          onPress={confirm}
          busy={busy}
          disabled={pending?.action === 'start' && !nickname.trim()}
        />
        <Button title="Cancel" variant="secondary" onPress={() => setPending(null)} disabled={busy} />
      </Dialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.md, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm },
  heading: { flex: 1 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700' },
  summary: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  offline: { color: colors.busy, fontSize: 15, paddingHorizontal: space.sm },
  loading: { marginTop: space.xl },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
