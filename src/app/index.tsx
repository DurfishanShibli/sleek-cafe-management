import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlayerTimer } from '@/components/player-timer';
import { StartForm } from '@/components/start-form';
import { Button, ErrorText } from '@/components/ui';
import { usePlayerSession } from '@/hooks/use-player-session';
import { colors, space } from '@/theme';

export default function Play() {
  const { session, error, refresh, start, end, dismiss } = usePlayerSession();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {session && <PlayerTimer key={session.id} session={session} onEnd={end} onDismiss={dismiss} />}
        {session === null && <StartForm onStart={start} />}
        {session === undefined && !error && <ActivityIndicator color={colors.free} size="large" />}
        {session === undefined && error && (
          <View style={styles.error}>
            <ErrorText>{error}</ErrorText>
            <Button title="Try again" variant="secondary" onPress={refresh} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: space.lg },
  error: { gap: space.md },
});
