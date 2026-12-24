import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error('Copy .env.example to .env.local, fill in the Supabase values and restart Expo.');
}

function connect(storageKey: string) {
  return createClient(url!, key!, {
    auth: {
      storage: localStorage,
      storageKey,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

// Play and Manage sign in separately, so staff signing in never ends a customer's sign-in
// on the same device.
export const playClient = connect('play-auth');
export const staffClient = connect('staff-auth');

// Phones pause timers in the background, so refresh sign-ins only while the app is open.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    for (const { auth } of [playClient, staffClient]) {
      if (state === 'active') auth.startAutoRefresh();
      else auth.stopAutoRefresh();
    }
  });
}
