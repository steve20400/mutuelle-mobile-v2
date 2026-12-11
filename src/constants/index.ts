export const APP_NAME = 'Mutuelle ENSPY';

/** Délai maximal d'une requête : l'hébergement gratuit met jusqu'à une minute à se réveiller. */
export const REQUEST_TIMEOUT_MS = 60_000;

/**
 * Liens vers des services extérieurs, complétés par un numéro ou une adresse.
 * Ce sont les seules adresses écrites dans le code : celles du serveur sont dans les fichiers .env.
 */
export const CONTACT_LINKS = {
  call: 'tel:+',
  whatsapp: 'https://wa.me/',
  email: 'mailto:',
} as const;

/** Mot de passe donné par le back-end à tout membre créé par le secrétaire général. */
export const TEMPORARY_PASSWORD = 'MonMot2Passe!';

export const SECURE_STORE_KEYS = {
  ACCESS_TOKEN: 'mutuelle_access_token',
  REFRESH_TOKEN: 'mutuelle_refresh_token',
  SESSION: 'mutuelle_session',
  PIN: 'mutuelle_pin',
  /** Adresse du serveur choisie dans l'écran de connexion (absente : adresses des fichiers .env). */
  SERVER_URL: 'mutuelle_server_url',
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
