/**
 * Réglages qui dépendent de l'environnement (développement, production).
 *
 * Ils viennent des fichiers .env, lus par Expo au moment de la compilation : seules les
 * variables préfixées EXPO_PUBLIC_ sont recopiées dans l'application. Aucune adresse n'est
 * écrite dans le code ; les valeurs possibles sont décrites dans .env.example.
 *   .env.production  serveur en ligne, utilisé par l'APK, la version Windows et la CI
 *   .env             poste du développeur, créé par scripts/installer.sh (non versionné)
 */

/** « a, b/ ,c » -> ['a', 'b', 'c'] : espaces et barres obliques finales retirés. */
function parseList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter((url) => url.length > 0);
}

/**
 * Adresses du serveur, essayées dans l'ordre : la première qui répond est retenue.
 * Plusieurs adresses servent en développement, quand le back-end a dû se replier sur un
 * autre port (8080 occupé : 8090…). EXPO_PUBLIC_API_URL (une seule adresse) reste acceptée.
 */
export const SERVER_URLS: readonly string[] = parseList(
  process.env.EXPO_PUBLIC_API_URLS ?? process.env.EXPO_PUBLIC_API_URL
);

if (SERVER_URLS.length === 0) {
  throw new Error(
    'Adresse du serveur absente : lancez scripts/installer.sh (ou copiez .env.example en .env) ' +
      'puis renseignez EXPO_PUBLIC_API_URLS.'
  );
}
