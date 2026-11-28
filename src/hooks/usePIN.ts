import { SECURE_STORE_KEYS } from '@/src/constants';
import { stockage } from '@/src/lib/storage';

/** Code PIN local : il verrouille l'application sur ce téléphone, le serveur ne le connaît pas. */
export async function savePIN(pin: string): Promise<void> {
  await stockage.ecrire(SECURE_STORE_KEYS.PIN, pin);
}

export async function verifyPIN(pin: string): Promise<boolean> {
  const stored = await stockage.lire(SECURE_STORE_KEYS.PIN);
  return stored === pin;
}

export async function hasPIN(): Promise<boolean> {
  const stored = await stockage.lire(SECURE_STORE_KEYS.PIN);
  return stored !== null && stored.length > 0;
}

export async function clearPIN(): Promise<void> {
  await stockage.effacer(SECURE_STORE_KEYS.PIN);
}
