/**
 * Routes du serveur appelées par l'application.
 *
 * Reprend les adresses de base du back-end (src/main/java/.../config/Routes.java) ; les
 * fonctions de src/api/services.ts les complètent avec les identifiants et les actions.
 * La liste complète des routes du serveur est dans docs/ROUTES-API.md du dépôt back-end.
 */
const API = '/api';

export const ROUTES_API = {
  // 1. Santé : sonde utilisée pour réveiller le serveur et choisir l'adresse active
  sante: `${API}/hello`,

  // 2. Authentification
  auth: `${API}/auth`,

  // 3. Membres
  membres: `${API}/membres`,

  // 4. Entrées d'argent
  versements: `${API}/versements`,

  // 5. Sorties d'argent
  sorties: `${API}/sorties`,
  prets: `${API}/prets`,
  remboursements: `${API}/remboursements`,

  // 6. Administration
  exercices: `${API}/exercices`,
  parametres: `${API}/parametres`,
  aidesParametres: `${API}/aides-parametres`,
  postes: `${API}/postes`,
} as const;
