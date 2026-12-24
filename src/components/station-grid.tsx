import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNow } from '@/hooks/use-now';
import { useStations } from '@/hooks/use-stations';
import { messageFor } from '@/lib/errors';
import { costFor, formatMoney } from '@/lib/money';
import { endSession, MAX_NICKNAME, nextStationCode, startSession, type Station } from '@/lib/sessions';
import { staffClient } from '@/lib/supabase';
import { elapsedMs, formatDuration } from '@/lib/time';
import { colors, display, radius, space } from '@/theme';
import { AddStation } from './add-station';
import { RecentSessions } from './recent-sessions';
import { StationCard } from './station-card';
import { StationDetails } from './station-details';
import { Button, Dialog, ErrorText, Field, Title } from './ui';

type Open =
  | { view: 'start' | 'end'; station: Station }
  | { view: 'settings'; stationId: string }
  | { view: 'add' }
  | { view: 'ended'; title: string; summary: string };

export function StationGrid() {
  const { stations, recent, error, connected, refresh } = useStations();
  const now = useNow();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<Open | null>(null);
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const playing = stations?.filter((station) => station.session) ?? [];
  const running = playing.reduce(
    (sum, { session }) => sum + costFor(elapsedMs(session!.started_at, now), session!.hourly_rate),
    0,
  );

  const close = () => setOpen(null);
  function show(next: Open) {
    setNickname('');
    setActionError(null);
    setOpen(next);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(messageFor(e));
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  const start = (station: Station) =>
    run(async () => {
      await startSession(staffClient, station.code, nickname);
      close();
    });

  const end = (station: Station) =>
    run(async () => {
      // The session ID was fixed when the dialog opened, so this can't end the next player's game.
      const session = await endSession(staffClient, station.session!.id);
      const ms = elapsedMs(session.started_at, session.ended_at);
      show({
        view: 'ended',
        title: `${session.nickname}: ${formatMoney(costFor(ms, session.hourly_rate))}`,
        summary: `Played ${formatDuration(ms)} on ${station.code}. The station is free again.`,
      });
    });

  return (
    <>
      <View style={styles.header}>
        <View style={styles.heading}>
          <Title>Stations</Title>
        </View>
        {stations && <Button title="Add station" icon="plus" onPress={() => show({ view: 'add' })} />}
      </View>

      {!connected && !error && (
        <Text accessibilityRole="alert" style={styles.offline}>
          Connection lost. Reconnecting…
        </Text>
      )}
      <ErrorText>{error}</ErrorText>
      {error && <Button title="Try again" variant="secondary" onPress={refresh} />}
      {!stations && !error && <ActivityIndicator color={colors.action} style={styles.loading} />}

      {stations && (
        <View style={styles.summary}>
          <Stat label="Available" value={String(stations.length - playing.length)} color={colors.free} />
          <Stat label="In use" value={String(playing.length)} color={colors.busy} />
          <Stat label="Running total" value={formatMoney(running)} color={colors.text} />
        </View>
      )}

      <View style={styles.grid}>
        {stations?.map((station) => (
          <View key={station.id} style={[styles.cell, { width: `${100 / columns}%` }]}>
            <StationCard
              station={station}
              now={now}
              onStart={() => show({ view: 'start', station })}
              onEnd={() => show({ view: 'end', station })}
              onSettings={() => show({ view: 'settings', stationId: station.id })}
            />
          </View>
        ))}
      </View>

      <RecentSessions sessions={recent} />
      {stations && (
        <Button
          title="Sign out"
          variant="plain"
          onPress={() => void staffClient.auth.signOut({ scope: 'local' })}
        />
      )}

      <Dialog visible={open !== null} title={titleFor(open, stations)} onClose={() => !busy && close()}>
        {open?.view === 'start' && (
          <>
            <Field
              label="Player nickname"
              value={nickname}
              onChangeText={setNickname}
              maxLength={MAX_NICKNAME}
              autoFocus
            />
            <ErrorText>{actionError}</ErrorText>
            <Button title="Start session" onPress={() => start(open.station)} busy={busy} disabled={!nickname.trim()} />
            <Button title="Cancel" variant="plain" onPress={close} disabled={busy} />
          </>
        )}
        {open?.view === 'end' && (
          <>
            <Text style={styles.text}>{open.station.code} will be free for the next player.</Text>
            <ErrorText>{actionError}</ErrorText>
            <Button title="End session" variant="danger" onPress={() => end(open.station)} busy={busy} />
            <Button title="Cancel" variant="plain" onPress={close} disabled={busy} />
          </>
        )}
        {open?.view === 'ended' && (
          <>
            <Text style={styles.text}>{open.summary}</Text>
            <Button title="Done" onPress={close} />
          </>
        )}
        {open?.view === 'add' && (
          <AddStation
            suggestedCode={nextStationCode(stations?.map(({ code }) => code) ?? [])}
            onAdded={async () => {
              await refresh();
              close();
            }}
            onClose={close}
          />
        )}
        {open?.view === 'settings' && (
          <Settings station={stations?.find(({ id }) => id === open.stationId)} onSaved={refresh} onClose={close} />
        )}
      </Dialog>
    </>
  );
}

function titleFor(open: Open | null, stations: Station[] | null) {
  switch (open?.view) {
    case 'start':
      return `Start ${open.station.code}`;
    case 'end':
      return `End ${open.station.session!.nickname}'s session?`;
    case 'ended':
      return open.title;
    case 'add':
      return 'Add a station';
    case 'settings':
      return stations?.find(({ id }) => id === open.stationId)?.code ?? '';
    default:
      return '';
  }
}

// Reads the live station, so the rate locks in front of staff if someone starts playing.
function Settings({ station, ...props }: { station?: Station; onSaved: () => void; onClose: () => void }) {
  return station ? <StationDetails key={station.id} station={station} {...props} /> : null;
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[display(38), { color }]}>
        {value}
      </Text>
      <Text numberOfLines={1} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  heading: { flex: 1 },
  offline: { color: colors.busy, fontSize: 15 },
  loading: { marginTop: space.xl },
  summary: { flexDirection: 'row', padding: space.md, borderRadius: radius.md, backgroundColor: colors.panel },
  stat: { flex: 1 },
  statLabel: { color: colors.muted, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -6 },
  cell: { padding: 6 },
  text: { color: colors.muted, fontSize: 16, lineHeight: 23 },
});
