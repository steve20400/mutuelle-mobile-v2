import { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAuthStore } from '@/src/store/authStore';
import { hasPIN } from '@/src/hooks/usePIN';

/**
 * Watches AppState changes and locks the app whenever it transitions to
 * 'background' (home button, app switcher, screen lock on both iOS and Android).
 *
 * 'inactive' (iOS only — notification centre, control centre) is intentionally
 * ignored so that a quick swipe-down and back does not trigger the lock.
 *
 * Called once in app/_layout; it only locks while the user is
 * authenticated and inside the protected area.
 */
export function useAppLock() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const lock = useAuthStore((s) => s.lock);

  useEffect(() => {
    if (!isAuthenticated) return;

    function handleStateChange(nextState: AppStateStatus) {
      // Sans code PIN enregistré (connexion pas encore terminée), le verrou serait sans issue.
      if (nextState === 'background') {
        void hasPIN().then((existe) => {
          if (existe) lock();
        });
      }
    }

    const subscription = AppState.addEventListener('change', handleStateChange);
    return () => subscription.remove();
  }, [isAuthenticated, lock]);
}
