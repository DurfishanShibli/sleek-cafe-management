import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { MAX_NICKNAME } from '@/lib/sessions';
import { colors, space } from '@/theme';
import { Icon } from './icon';
import { Scanner } from './scanner';
import { Button, Field, Title } from './ui';

type Props = { onStart: (stationCode: string, nickname: string) => Promise<void> };

export function StartForm({ onStart }: Props) {
  const [nickname, setNickname] = useState('');
  const [scanning, setScanning] = useState(false);

  return (
    <>
      <View style={styles.hero}>
        <Svg width={168} height={168} viewBox="0 0 168 168" style={StyleSheet.absoluteFill} aria-hidden>
          <Path
            d="M4 44V24A20 20 0 0 1 24 4H44M124 4H144A20 20 0 0 1 164 24V44M164 124V144A20 20 0 0 1 144 164H124M44 164H24A20 20 0 0 1 4 144V124"
            stroke={colors.action}
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
        <Icon name="gamepad" color={colors.text} size={92} />
      </View>
      <View>
        <Title size={56}>Ready to play?</Title>
        <Text style={styles.intro}>Enter a nickname, then scan the QR code on your station.</Text>
      </View>
      <Field
        label="Nickname"
        value={nickname}
        onChangeText={setNickname}
        maxLength={MAX_NICKNAME}
        autoCorrect={false}
        returnKeyType="done"
      />
      <Button title="Scan to start" icon="scan" onPress={() => setScanning(true)} disabled={!nickname.trim()} />
      {scanning && (
        <Scanner onCode={(code) => onStart(code, nickname)} onClose={() => setScanning(false)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { width: 168, height: 168, marginBottom: space.md, alignItems: 'center', justifyContent: 'center' },
  intro: { color: colors.muted, fontSize: 17, lineHeight: 24 },
});
