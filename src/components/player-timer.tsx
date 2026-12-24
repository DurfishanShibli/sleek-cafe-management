import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNow } from '@/hooks/use-now';
import { messageFor } from '@/lib/errors';
import { costFor, formatMoney, formatRate } from '@/lib/money';
import type { PlayerSession } from '@/lib/sessions';
import { elapsedMs } from '@/lib/time';
import { colors, display, space } from '@/theme';
import { Clock } from './clock';
import { HourRing } from './hour-ring';
import { Button, Dialog, ErrorText, Title } from './ui';

type Props = { session: PlayerSession; onEnd: () => Promise<void>; onDismiss: () => void };

export function PlayerTimer({ session, onEnd, onDismiss }: Props) {
  const now = useNow();
  const { width } = useWindowDimensions();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ended = session.ended_at !== null;
  const ms = elapsedMs(session.started_at, session.ended_at ?? now);
  const cost = formatMoney(costFor(ms, session.hourly_rate));
  const ring = Math.min(width - space.lg * 2, 340);

  async function end() {
    setBusy(true);
    setError(null);
    try {
      await onEnd();
      setConfirming(false);
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.panel}>
      <Title size={36}>{ended ? 'Session ended' : `Playing as ${session.nickname}`}</Title>

      <HourRing ms={ms} size={ring} color={ended ? colors.free : colors.action} complete={ended}>
        <Text style={[display(30), styles.station]}>{session.station.code}</Text>
        <Clock ms={ms} size={ring * 0.21} />
        {session.hourly_rate > 0 && (
          <Text style={[display(34), styles.cost]}>
            {cost}
            <Text style={styles.costNote}>{ended ? ' total' : ' so far'}</Text>
          </Text>
        )}
      </HourRing>

      <Text style={styles.detail}>
        {ended ? `Thanks for playing, ${session.nickname}!` : formatRate(session.hourly_rate)}
      </Text>

      <View style={styles.action}>
        {ended ? (
          <Button title="Start another session" onPress={onDismiss} />
        ) : (
          <Button title="End session" variant="danger" onPress={() => setConfirming(true)} />
        )}
      </View>

      <Dialog visible={confirming && !ended} title="End your session?" onClose={() => setConfirming(false)}>
        <Text style={styles.detail}>
          Your timer will stop{session.hourly_rate > 0 ? ` at about ${cost}` : ''} and {session.station.code} will be
          free for the next player.
        </Text>
        <ErrorText>{error}</ErrorText>
        <Button title="Yes, end it" variant="danger" onPress={end} busy={busy} />
        <Button title="Keep playing" variant="secondary" onPress={() => setConfirming(false)} disabled={busy} />
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { alignItems: 'center', gap: space.md },
  station: { color: colors.muted },
  cost: { color: colors.busy },
  costNote: { color: colors.muted, fontSize: 24 },
  detail: { color: colors.muted, fontSize: 17, lineHeight: 24 },
  action: { width: '100%', marginTop: space.sm },
});
