import { StyleSheet, Text, View } from 'react-native';
import { formatDuration } from '@/lib/time';
import { colors, display } from '@/theme';

/** Elapsed time. Each digit has a fixed width, so the time doesn't shake as it counts. */
export function Clock({ ms, size, color = colors.text }: { ms: number; size: number; color?: string }) {
  const time = formatDuration(ms);
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={time} style={styles.row}>
      {time.split('').map((character, index) => (
        <Text
          key={index}
          allowFontScaling={false}
          style={[
            display(size),
            styles.digit,
            { color, width: size * (character === ':' ? 0.24 : 0.47) },
          ]}
        >
          {character}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  digit: { textAlign: 'center' },
});
