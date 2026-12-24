import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { messageFor } from '@/lib/errors';
import { colors, radius, space } from '@/theme';
import { Button, ErrorText, Title } from './ui';

type Props = { onCode: (code: string) => Promise<void>; onClose: () => void };

export function Scanner({ onCode, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The camera reports the same code many times a second. Only the first one counts.
  const locked = useRef(false);

  async function handleScan({ data }: BarcodeScanningResult) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await onCode(data);
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }

  function scanAgain() {
    setError(null);
    locked.current = false;
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.md }]}>
        <Title size={36}>Scan the station QR code</Title>

        <View style={styles.viewfinder}>
          {permission?.granted && (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleScan}
            />
          )}
          {busy && (
            <View style={styles.starting}>
              <ActivityIndicator color={colors.action} size="large" />
              <Text style={styles.hint}>Starting your session…</Text>
            </View>
          )}
        </View>

        {permission && !permission.granted && (
          <>
            <Text style={styles.hint}>
              {permission.canAskAgain
                ? 'The camera is used only to read the code on your station.'
                : 'Camera access is off. Turn it on in Settings to scan.'}
            </Text>
            {permission.canAskAgain ? (
              <Button title="Allow camera" onPress={requestPermission} />
            ) : (
              <Button title="Open Settings" onPress={() => void Linking.openSettings()} />
            )}
          </>
        )}

        <ErrorText>{error}</ErrorText>
        {error && <Button title="Scan again" onPress={scanAgain} />}
        <Button title="Cancel" variant="secondary" onPress={onClose} disabled={busy} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: space.md, paddingHorizontal: space.lg, backgroundColor: colors.background },
  viewfinder: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.action,
    backgroundColor: colors.panel,
  },
  starting: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    backgroundColor: 'rgba(11, 27, 43, 0.88)',
  },
  hint: { color: colors.muted, fontSize: 16, lineHeight: 22 },
});
