import { useEffect } from 'react';
import { AppState } from 'react-native';

/** Runs the callback whenever the app comes back to the foreground. */
export function useAppResume(onResume: () => void) {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') onResume();
    });
    return () => subscription.remove();
  }, [onResume]);
}
