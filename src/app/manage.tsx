import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StaffSignIn } from '@/components/staff-sign-in';
import { StationGrid } from '@/components/station-grid';
import { useStaffAuth } from '@/hooks/use-staff-auth';
import { colors, space } from '@/theme';

export default function Manage() {
  const session = useStaffAuth();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      {session && <StationGrid />}
      {session === null && (
        <ScrollView contentContainerStyle={styles.signIn} keyboardShouldPersistTaps="handled">
          <StaffSignIn />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  signIn: { flexGrow: 1, justifyContent: 'center', padding: space.lg },
});
