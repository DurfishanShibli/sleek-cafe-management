import { StyleSheet, Text, View } from 'react-native';
import type { Station } from '@/lib/sessions';
import { elapsedMs, formatDuration } from '@/lib/time';
import { colors, radius, space } from '@/theme';
import { Button } from './ui';

type Props = { station: Station; now: number; onStart: () => void; onEnd: () => void };

export function StationCard({ station, now, onStart, onEnd }: Props) {
  const { code, session } = station;
  return (
    <View style={[styles.card, session && styles.busyCard]}>
      <Text style={styles.code}>{code}</Text>
      <Text style={[styles.status, { color: session ? colors.busy : colors.free }]}>
        {session ? 'In use' : 'Available'}
      </Text>
      <View style={styles.details}>
        {session && (
          <>
            <Text numberOfLines={1} style={styles.nickname}>
              {session.nickname}
            </Text>
            <Text style={styles.time}>{formatDuration(elapsedMs(session.started_at, now))}</Text>
          </>
        )}
      </View>
      {session ? (
        <Button title="End" variant="danger" onPress={onEnd} accessibilityLabel={`End ${code}`} />
      ) : (
        <Button title="Start" variant="secondary" onPress={onStart} accessibilityLabel={`Start ${code}`} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  busyCard: { borderColor: colors.busy },
  code: { color: colors.text, fontSize: 20, fontWeight: '700' },
  status: { marginTop: space.xs, fontSize: 14, fontWeight: '600' },
  details: { height: 60, marginVertical: space.sm, justifyContent: 'center' },
  nickname: { color: colors.muted, fontSize: 15 },
  time: { color: colors.text, fontSize: 24, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
