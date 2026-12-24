import { Pressable, StyleSheet, Text, View } from 'react-native';
import { costFor, formatMoney } from '@/lib/money';
import type { Station } from '@/lib/sessions';
import { elapsedMs } from '@/lib/time';
import { colors, display, radius, space } from '@/theme';
import { Clock } from './clock';
import { Icon } from './icon';
import { Button } from './ui';

const HOUR = 3_600_000;

type Props = {
  station: Station;
  now: number;
  onStart: () => void;
  onEnd: () => void;
  onSettings: () => void;
};

export function StationCard({ station, now, onStart, onEnd, onSettings }: Props) {
  const { code, session, hourly_rate: rate } = station;
  const ms = session ? elapsedMs(session.started_at, now) : 0;
  const status = session ? colors.busy : colors.free;

  return (
    <View style={[styles.card, session && styles.inUse]}>
      <View style={styles.header}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[display(30), styles.code]}>
          {code}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${code} rate and QR code`}
          hitSlop={8}
          onPress={onSettings}
          style={({ pressed }) => [styles.settings, pressed && styles.pressed]}
        >
          <Icon name="settings" color={colors.muted} size={20} />
        </Pressable>
      </View>
      <View style={styles.status}>
        <View style={[styles.dot, { backgroundColor: status }]} />
        <Text style={[styles.statusText, { color: status }]}>{session ? 'In use' : 'Available'}</Text>
      </View>

      <View style={styles.details}>
        {session ? (
          <>
            <Text numberOfLines={1} style={styles.muted}>
              {session.nickname}
            </Text>
            <Clock ms={ms} size={38} />
            <Text style={styles.cost}>
              {rate > 0 ? `${formatMoney(costFor(ms, rate))} so far` : 'No charge'}
            </Text>
          </>
        ) : rate > 0 ? (
          <Text style={[display(40), styles.rate]}>
            {formatMoney(rate)}
            <Text style={styles.perHour}>/hour</Text>
          </Text>
        ) : (
          <Text style={styles.muted}>No rate set</Text>
        )}
      </View>

      <View style={[styles.track, !session && styles.hidden]}>
        <View style={[styles.fill, { width: `${((ms % HOUR) / HOUR) * 100}%` }]} />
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
    borderColor: 'transparent',
    backgroundColor: colors.panel,
  },
  inUse: { borderColor: colors.busy, backgroundColor: colors.raised },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  code: { flex: 1, color: colors.text },
  settings: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  pressed: { opacity: 0.6 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 14, fontWeight: '700' },
  details: { height: 112, justifyContent: 'center' },
  muted: { color: colors.muted, fontSize: 15 },
  rate: { color: colors.text },
  perHour: { color: colors.muted, fontSize: 22 },
  cost: { color: colors.busy, fontSize: 15, fontWeight: '700' },
  track: { height: 4, marginBottom: space.md, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.background },
  hidden: { opacity: 0 },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.busy },
});
