import { StaffSignIn } from '@/components/staff-sign-in';
import { StationGrid } from '@/components/station-grid';
import { Screen } from '@/components/ui';
import { useStaffAuth } from '@/hooks/use-staff-auth';

export default function Manage() {
  const session = useStaffAuth();
  return (
    <Screen centered={!session}>
      {session && <StationGrid />}
      {session === null && <StaffSignIn />}
    </Screen>
  );
}
