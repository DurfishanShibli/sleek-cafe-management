import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNow } from '@/hooks/use-now';
import { messageFor } from '@/lib/errors';
import type { PlayerSession } from '@/lib/sessions';
import { elapsedMs, formatDuration } from '@/lib/time';
import { colors, space } from '@/theme';
import { Button, Dialog, ErrorText } from './ui';

type Props = { session: PlayerSession; onEnd: () => Promise<void>; onDismiss: () => void };

export function PlayerTimer({ session, onEnd, onDismiss }: Props) {
  const now = useNow();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ended = session.ended_at !== null;
  const time = formatDuration(elapsedMs(session.started_at, session.ended_at ?? now));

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
      <Text accessibilityRole="header" style={styles.station}>
        {session.station.code}
      </Text>
      <Text style={[styles.status, { color: ended ? colors.muted : colors.free }]}>
        {ended ? `Session ended. Thanks for playing, ${session.nickname}!` : `Playing as ${session.nickname}`}
      </Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={styles.time}>
        {time}
      </Text>
      {ended ? (
        <Button title="Start another session" onPress={onDismiss} />
      ) : (
        <Button title="End session" variant="danger" onPress={() => setConfirming(true)} />
      )}

      <Dialog visible={confirming && !ended} title="End your session?" onClose={() => setConfirming(false)}>
        <Text style={styles.detail}>Your timer will stop and {session.station.code} will be free for the next player.</Text>
        <ErrorText>{error}</ErrorText>
        <Button title="Yes, end it" variant="danger" onPress={end} busy={busy} />
        <Button title="Keep playing" variant="secondary" onPress={() => setConfirming(false)} disabled={busy} />
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: space.sm },
  station: { color: colors.text, fontSize: 28, fontWeight: '700', textAlign: 'center' },
  status: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  time: {
    marginVertical: space.lg,
    color: colors.text,
    fontSize: 72,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  detail: { color: colors.muted, fontSize: 16, lineHeight: 22 },
});
