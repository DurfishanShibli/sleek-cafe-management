import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { staffClient } from '@/lib/supabase';

/** undefined while loading, null when signed out. */
export function useStaffAuth() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const { data } = staffClient.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

export async function signInStaff(email: string, password: string) {
  const { data, error } = await staffClient.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (data.user.app_metadata.role !== 'staff') {
    await staffClient.auth.signOut({ scope: 'local' });
    throw new Error('Invalid login credentials');
  }
}
