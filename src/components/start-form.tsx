import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MAX_NICKNAME } from '@/lib/sessions';
import { colors, space } from '@/theme';
import { Scanner } from './scanner';
import { Button, Field } from './ui';

type Props = { onStart: (stationCode: string, nickname: string) => Promise<void> };

export function StartForm({ onStart }: Props) {
  const [nickname, setNickname] = useState('');
  const [scanning, setScanning] = useState(false);

  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>
        Ready to play?
      </Text>
      <Text style={styles.intro}>Enter a nickname, then scan the QR code on your PS5 station.</Text>
      <Field
        label="Nickname"
        value={nickname}
        onChangeText={setNickname}
        maxLength={MAX_NICKNAME}
        autoCorrect={false}
        returnKeyType="done"
      />
      <Button title="Scan to start" onPress={() => setScanning(true)} disabled={!nickname.trim()} />
      {scanning && (
        <Scanner onCode={(code) => onStart(code, nickname)} onClose={() => setScanning(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: space.md },
  title: { color: colors.text, fontSize: 32, fontWeight: '700' },
  intro: { color: colors.muted, fontSize: 17, lineHeight: 24 },
});
