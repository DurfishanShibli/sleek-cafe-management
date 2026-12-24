import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { colors } from '@/theme';

const HOUR = 3_600_000;
const TICKS = Array.from({ length: 12 }, (_, index) => index * 30);

type Props = { ms: number; size: number; color: string; complete?: boolean; children: ReactNode };

/** A one-hour dial, matching the hourly rate. It fills once for every hour played. */
export function HourRing({ ms, size, color, complete, children }: Props) {
  const stroke = 12;
  const center = size / 2;
  const ring = center - 26;
  const length = 2 * Math.PI * ring;
  const progress = complete ? 1 : (ms % HOUR) / HOUR;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} aria-hidden>
        {TICKS.map((angle) => (
          <Line
            key={angle}
            x1={center}
            x2={center}
            y1={2}
            y2={angle % 90 === 0 ? 12 : 8}
            stroke={angle % 90 === 0 ? colors.muted : colors.line}
            strokeWidth={2}
            strokeLinecap="round"
            transform={`rotate(${angle} ${center} ${center})`}
          />
        ))}
        <Circle cx={center} cy={center} r={ring} fill={colors.panel} stroke={colors.raised} strokeWidth={stroke} />
        <Circle
          cx={center}
          cy={center}
          r={ring}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${length} ${length}`}
          strokeDashoffset={length * (1 - progress)}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
