import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Stockage des jetons, de la session et du code PIN.
 * Sur téléphone : trousseau sécurisé (expo-secure-store).
 * Sur navigateur (démonstration web) : localStorage, car SecureStore n'y existe pas.
 */
const surNavigateur = Platform.OS === 'web';

interface StockageNavigateur {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

function localStorageDisponible(): StockageNavigateur | null {
  try {
    const stockageWeb = (globalThis as unknown as { localStorage?: StockageNavigateur }).localStorage;
    return stockageWeb ?? null;
  } catch {
    return null;
  }
}

export const stockage = {
  async lire(cle: string): Promise<string | null> {
    if (surNavigateur) {
      try {
        return localStorageDisponible()?.getItem(cle) ?? null;
      } catch {
        return null;
      }
    }
    return SecureStore.getItemAsync(cle);
  },

  async ecrire(cle: string, valeur: string): Promise<void> {
    if (surNavigateur) {
      try {
        localStorageDisponible()?.setItem(cle, valeur);
      } catch {
        // stockage refusé (navigation privée) : la session ne survivra pas au rechargement
      }
      return;
    }
    await SecureStore.setItemAsync(cle, valeur);
  },

  async effacer(cle: string): Promise<void> {
    if (surNavigateur) {
      try {
        localStorageDisponible()?.removeItem(cle);
      } catch {
        // rien à faire
      }
      return;
    }
    await SecureStore.deleteItemAsync(cle);
  },
};
