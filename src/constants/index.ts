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

/**
 * Couleurs de la version 2, tirées du sceau de l'ENSPY (orange) : l'orange vif marque l'application,
 * l'orange profond porte les boutons et les textes (5,6:1 sur blanc). L'attente est en violet et
 * l'alerte en grenat, pour ne pas les confondre avec l'orange.
 */
export const COLORS = {
  primary: '#C2410C',
  primaryLight: '#9A3412',
  primaryTint: '#FFEDD5',
  accent: '#F97A00',
  ink: '#1C1917',
  dark: '#2A1406',
  success: '#9A3412',
  warning: '#6D28D9',
  error: '#9F1239',
  info: '#1D4ED8',
  white: '#FFFFFF',
  black: '#000000',
  gray: {
    50: '#F5F4F2',
    100: '#F0EEEB',
    200: '#E7E3DF',
    300: '#D6D1CC',
    400: '#A8A29E',
    500: '#6E6762',
    600: '#57534E',
    700: '#44403C',
    800: '#292524',
    900: '#1C1917',
  },
} as const;
