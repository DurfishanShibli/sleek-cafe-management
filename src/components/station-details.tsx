import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { messageFor } from '@/lib/errors';
import { printStationQr } from '@/lib/print-qr';
import { setStationRate, type Station } from '@/lib/sessions';
import { staffClient } from '@/lib/supabase';
import { colors, radius, space } from '@/theme';
import { Icon } from './icon';
import { QrCode } from './qr-code';
import { Button, ErrorText, RateField } from './ui';

type Props = { station: Station; onSaved: () => void; onClose: () => void };

export function StationDetails({ station, onSaved, onClose }: Props) {
  const [rate, setRate] = useState(String(station.hourly_rate));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const player = station.session?.nickname;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await setStationRate(staffClient, station.id, Number(rate));
      onSaved();
      onClose();
    } catch (e) {
      setError(messageFor(e));
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <RateField value={player ? String(station.hourly_rate) : rate} onChange={setRate} disabled={Boolean(player)} />
      {player ? (
        <View style={styles.locked}>
          <Icon name="lock" color={colors.busy} size={20} />
          <Text style={styles.lockedText}>
            {player} is playing, so the rate is locked. You can change it when the session ends.
          </Text>
        </View>
      ) : (
        <Button
          title="Save rate"
          onPress={save}
          busy={busy}
          disabled={rate === '' || Number(rate) === station.hourly_rate}
        />
      )}
      <ErrorText>{error}</ErrorText>

      <View style={styles.qr}>
        <QrCode value={station.code} size={176} />
        <Text style={styles.hint}>Customers scan this code to start playing.</Text>
      </View>
      <Button title="Print QR code" icon="printer" variant="secondary" onPress={() => void printStationQr(station.code)} />
      <Button title="Close" variant="plain" onPress={onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  locked: {
    flexDirection: 'row',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.sm,
    backgroundColor: colors.raised,
  },
  lockedText: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 21 },
  qr: { alignItems: 'center', gap: space.sm, marginTop: space.sm },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
