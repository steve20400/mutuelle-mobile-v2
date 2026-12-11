import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Stockage des jetons, de la session et du code PIN.
 * Sur téléphone : trousseau sécurisé (expo-secure-store).
 * Sur navigateur (démonstration web) : localStorage, car SecureStore n'y existe pas.
 */
const inBrowser = Platform.OS === 'web';

interface BrowserStorage {
  getItem(itemKey: string): string | null;
  setItem(itemKey: string, value: string): void;
  removeItem(itemKey: string): void;
}

function localStorageAvailable(): BrowserStorage | null {
  try {
    const webStorage = (globalThis as unknown as { localStorage?: BrowserStorage }).localStorage;
    return webStorage ?? null;
  } catch {
    return null;
  }
}

export const storage = {
  async read(itemKey: string): Promise<string | null> {
    if (inBrowser) {
      try {
        return localStorageAvailable()?.getItem(itemKey) ?? null;
      } catch {
        return null;
      }
    }
    return SecureStore.getItemAsync(itemKey);
  },

  async write(itemKey: string, value: string): Promise<void> {
    if (inBrowser) {
      try {
        localStorageAvailable()?.setItem(itemKey, value);
      } catch {
        // stockage refusé (navigation privée) : la session ne survivra pas au rechargement
      }
      return;
    }
    await SecureStore.setItemAsync(itemKey, value);
  },

  async clear(itemKey: string): Promise<void> {
    if (inBrowser) {
      try {
        localStorageAvailable()?.removeItem(itemKey);
      } catch {
        // rien à faire
      }
      return;
    }
    await SecureStore.deleteItemAsync(itemKey);
  },
};
