export const APP_NAME = 'Mutuelle ENSPY';

/** Délai maximal d'une requête : l'hébergement gratuit met jusqu'à une minute à se réveiller. */
export const REQUEST_TIMEOUT_MS = 60_000;

export const SECURE_STORE_KEYS = {
  ACCESS_TOKEN: 'mutuelle_access_token',
  REFRESH_TOKEN: 'mutuelle_refresh_token',
  SESSION: 'mutuelle_session',
  PIN: 'mutuelle_pin',
  /** Adresse du serveur choisie dans l'écran de connexion (absente : adresses des fichiers .env). */
  SERVER_URL: 'mutuelle_server_url',
  /** Protection renforcée (FLAG_SECURE) : vignette noire sur Android 12 et moins, bloque les captures. */
  ENHANCED_SCREEN_PROTECTION: 'mutuelle_enhanced_screen_protection',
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
