import { SECURE_STORE_KEYS } from '@/src/constants';
import { storage } from '@/src/lib/storage';

/** Code PIN local : il verrouille l'application sur ce téléphone, le serveur ne le connaît pas. */
export async function savePIN(pin: string): Promise<void> {
  await storage.write(SECURE_STORE_KEYS.PIN, pin);
}

export async function verifyPIN(pin: string): Promise<boolean> {
  const stored = await storage.read(SECURE_STORE_KEYS.PIN);
  return stored === pin;
}

export async function hasPIN(): Promise<boolean> {
  const stored = await storage.read(SECURE_STORE_KEYS.PIN);
  return stored !== null && stored.length > 0;
}

export async function clearPIN(): Promise<void> {
  await storage.clear(SECURE_STORE_KEYS.PIN);
}
