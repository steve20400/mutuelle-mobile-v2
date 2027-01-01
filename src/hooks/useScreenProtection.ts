import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { SECURE_STORE_KEYS } from '@/src/constants';
import { storage } from '@/src/lib/storage';

const ENABLED_VALUE = '1';
const DISABLED_VALUE = '0';

/**
 * Active ou désactive FLAG_SECURE (Android) / la protection contre les captures (iOS).
 * Sur Android 13+, la vignette des applications récentes est déjà masquée par le plugin
 * natif sans bloquer les captures ; cette option renforce la protection pour Android 12
 * et moins au prix du blocage des captures et de l'enregistrement d'écran.
 */
export async function applyScreenProtection(enabled: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (enabled) {
      await ScreenCapture.preventScreenCaptureAsync();
    } else {
      await ScreenCapture.allowScreenCaptureAsync();
    }
  } catch {
    // Certains environnements peuvent refuser l'appel : on ne bloque pas l'utilisateur.
  }
}

export async function loadScreenProtectionSetting(): Promise<boolean> {
  const stored = await storage.read(SECURE_STORE_KEYS.ENHANCED_SCREEN_PROTECTION);
  return stored === ENABLED_VALUE;
}

export async function saveScreenProtectionSetting(enabled: boolean): Promise<void> {
  await storage.write(
    SECURE_STORE_KEYS.ENHANCED_SCREEN_PROTECTION,
    enabled ? ENABLED_VALUE : DISABLED_VALUE,
  );
  await applyScreenProtection(enabled);
}

/**
 * Applique la préférence « Protection renforcée » dès le démarrage de l'application.
 * Appelé une fois dans app/_layout.tsx.
 */
export function useScreenProtection() {
  useEffect(() => {
    void loadScreenProtectionSetting().then(applyScreenProtection);
  }, []);
}
