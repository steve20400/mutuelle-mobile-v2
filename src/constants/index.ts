export const APP_NAME = 'Mutuelle ENSPY';

/**
 * Adresse du back-end, lue à la compilation (variable EXPO_PUBLIC_API_URL).
 * Les chemins appelés commencent tous par /api.
 * - Émulateur Android avec un back-end local : http://10.0.2.2:8080
 * - Téléphone sur le même Wi-Fi : http://<IP de la machine>:8080
 */
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? 'https://mutuelle-back-v2.onrender.com'
).replace(/\/+$/, '');

/** Délai maximal d'une requête : l'hébergement gratuit met jusqu'à une minute à se réveiller. */
export const DELAI_REQUETE_MS = 60_000;

/** Mot de passe donné par le back-end à tout membre créé par le secrétaire général. */
export const MOT_DE_PASSE_PROVISOIRE = 'MonMot2Passe!';

export const SECURE_STORE_KEYS = {
  ACCESS_TOKEN: 'mutuelle_access_token',
  REFRESH_TOKEN: 'mutuelle_refresh_token',
  SESSION: 'mutuelle_session',
  PIN: 'mutuelle_pin',
} as const;

export const PIN_LENGTH = 4;

export const COLORS = {
  primary: '#0D1F3C',
  primaryLight: '#1A3357',
  accent: '#2DD4BF',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  white: '#FFFFFF',
  black: '#000000',
  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },
} as const;
