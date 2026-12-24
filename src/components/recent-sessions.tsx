import { StyleSheet, Text, View } from 'react-native';
import { costFor, formatMoney } from '@/lib/money';
import type { EndedSession } from '@/lib/sessions';
import { elapsedMs, formatDuration } from '@/lib/time';
import { colors, display, radius, space } from '@/theme';
import { Title } from './ui';

export function RecentSessions({ sessions }: { sessions: EndedSession[] }) {
  if (!sessions.length) return null;
  return (
    <View>
      <Title size={32}>Just finished</Title>
      <View style={styles.list}>
        {sessions.map((session, index) => {
          const ms = elapsedMs(session.started_at, session.ended_at);
          return (
            <View key={session.id} style={[styles.row, index > 0 && styles.divider]}>
              <View style={styles.who}>
                <Text numberOfLines={1} style={styles.name}>
                  {session.nickname}
                </Text>
                <Text style={styles.detail}>
                  {session.station.code}, {formatDuration(ms)}
                </Text>
              </View>
              <Text style={[display(30), styles.total]}>{formatMoney(costFor(ms, session.hourly_rate))}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: colors.panel },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm + space.xs },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  who: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  detail: { marginTop: 2, color: colors.muted, fontSize: 14 },
  total: { color: colors.text },
});
