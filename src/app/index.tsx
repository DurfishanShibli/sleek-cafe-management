import { ActivityIndicator } from 'react-native';
import { PlayerTimer } from '@/components/player-timer';
import { StartForm } from '@/components/start-form';
import { Button, ErrorText, Screen } from '@/components/ui';
import { usePlayerSession } from '@/hooks/use-player-session';
import { colors } from '@/theme';

export default function Play() {
  const { session, error, refresh, start, end, dismiss } = usePlayerSession();
  return (
    <Screen centered>
      {session && <PlayerTimer key={session.id} session={session} onEnd={end} onDismiss={dismiss} />}
      {session === null && <StartForm onStart={start} />}
      {session === undefined && !error && <ActivityIndicator color={colors.action} size="large" />}
      {session === undefined && error && (
        <>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" variant="secondary" onPress={refresh} />
        </>
      )}
    </Screen>
  );
}
