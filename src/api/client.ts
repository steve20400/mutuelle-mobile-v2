import { DELAI_REQUETE_MS, SECURE_STORE_KEYS } from '@/src/constants';
import { ADRESSES_SERVEUR } from '@/src/config/environnement';
import { ROUTES_API } from './routes';
import { stockage } from '@/src/lib/storage';
import { useNetworkStore } from '@/src/store/networkStore';

/** Erreur renvoyée par toutes les fonctions d'accès au back-end. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function estApiError(erreur: unknown): erreur is ApiError {
  return erreur instanceof ApiError;
}

/** Message à montrer à l'utilisateur, quelle que soit la forme de l'erreur. */
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof Error && erreur.message) return erreur.message;
  return 'Une erreur inattendue est survenue.';
}

type Methode = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface OptionsRequete {
  methode?: Methode;
  corps?: unknown;
  /** Ne pas tenter de renouveler le jeton (connexion, renouvellement lui-même). */
  sansRenouvellement?: boolean;
}

// ─── Session expirée ─────────────────────────────────────────────────────────
// Le magasin de session s'abonne ici pour déconnecter l'utilisateur quand le
// renouvellement du jeton échoue (sans dépendance circulaire entre modules).
let auditeurSessionExpiree: (() => void) | null = null;

export function surSessionExpiree(auditeur: () => void): void {
  auditeurSessionExpiree = auditeur;
}

export async function enregistrerJetons(acces?: string, renouvellement?: string): Promise<void> {
  if (acces) await stockage.ecrire(SECURE_STORE_KEYS.ACCESS_TOKEN, acces);
  if (renouvellement) await stockage.ecrire(SECURE_STORE_KEYS.REFRESH_TOKEN, renouvellement);
}

export async function effacerJetons(): Promise<void> {
  await stockage.effacer(SECURE_STORE_KEYS.ACCESS_TOKEN);
  await stockage.effacer(SECURE_STORE_KEYS.REFRESH_TOKEN);
}

// ─── Renouvellement du jeton d'accès ─────────────────────────────────────────
let renouvellementEnCours: Promise<string | null> | null = null;

async function renouvelerJeton(): Promise<string | null> {
  if (renouvellementEnCours) return renouvellementEnCours;

  renouvellementEnCours = (async () => {
    const jetonRenouvellement = await stockage.lire(SECURE_STORE_KEYS.REFRESH_TOKEN);
    if (!jetonRenouvellement) return null;
    try {
      const reponse = await fetch(`${adresseActive}${ROUTES_API.auth}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: jetonRenouvellement }),
      });
      if (!reponse.ok) {
        await effacerJetons();
        auditeurSessionExpiree?.();
        return null;
      }
      const donnees = (await reponse.json()) as { token?: string; refreshToken?: string };
      if (!donnees.token) return null;
      await enregistrerJetons(donnees.token, donnees.refreshToken);
      return donnees.token;
    } catch {
      return null;
    }
  })().finally(() => {
    renouvellementEnCours = null;
  });

  return renouvellementEnCours;
}

// ─── Adresse du serveur ──────────────────────────────────────────────────────
// La liste vient de EXPO_PUBLIC_API_URLS (fichiers .env). En production elle ne contient que
// le serveur en ligne ; en développement, plusieurs ports possibles du back-end local.
let adresseActive = ADRESSES_SERVEUR[0];

/** Adresse du serveur utilisée en ce moment (affichée dans l'écran Compte). */
export const adresseServeur = (): string => adresseActive;

/** Interroge chaque adresse de la liste, dans l'ordre, et retient la première qui répond. */
async function sonderAdresses(delaiMs: number): Promise<boolean> {
  for (const adresse of ADRESSES_SERVEUR) {
    const controleur = new AbortController();
    const minuterie = setTimeout(() => controleur.abort(), delaiMs);
    try {
      const reponse = await fetch(`${adresse}${ROUTES_API.sante}`, { signal: controleur.signal });
      if (reponse.ok) {
        adresseActive = adresse;
        return true;
      }
    } catch {
      // adresse injoignable (serveur endormi, port fermé) : on passe à la suivante
    } finally {
      clearTimeout(minuterie);
    }
  }
  return false;
}

// ─── Réveil du serveur ───────────────────────────────────────────────────────
// L'hébergement gratuit endort le serveur après 15 minutes sans requête ; son
// redémarrage dépasse parfois deux minutes. Avant une connexion, on attend qu'il
// réponde au lieu d'échouer au bout du délai normal d'une requête.
const DUREE_MAX_REVEIL_MS = 180_000;

export async function reveillerServeur(): Promise<void> {
  const debut = Date.now();
  while (Date.now() - debut < DUREE_MAX_REVEIL_MS) {
    if (await sonderAdresses(25_000)) return;
    // serveur encore endormi ou réseau coupé : on réessaie
    await new Promise((resoudre) => setTimeout(resoudre, 4_000));
  }
  throw new ApiError(
    0,
    'REVEIL',
    "Le serveur ne s'est pas réveillé après 3 minutes. Vérifiez votre connexion, puis réessayez."
  );
}

/** Réveil discret dès l'ouverture de l'application, pendant que l'utilisateur saisit son code. */
export function amorcerReveil(): void {
  sonderAdresses(DELAI_REQUETE_MS).catch(() => undefined);
}

// ─── Messages par défaut ─────────────────────────────────────────────────────
function messageParDefaut(status: number): string {
  if (status === 400) return 'Données refusées par le serveur. Vérifiez les champs saisis.';
  if (status === 401) return 'Session expirée, veuillez vous reconnecter.';
  if (status === 403) return "Votre rôle ne permet pas d'effectuer cette action.";
  if (status === 404) return 'Élément introuvable. Il a peut-être été supprimé.';
  if (status === 409) return 'Cette opération entre en conflit avec une autre, réessayez.';
  if (status >= 500) return 'Le serveur a rencontré une erreur. Réessayez dans un instant.';
  return 'Une erreur est survenue.';
}

/** Le back-end renvoie ses erreurs sous plusieurs formes : objet JSON avec message, texte brut ou rien. */
function extraireMessage(donnees: unknown, status: number): string {
  if (typeof donnees === 'string' && donnees.trim() && donnees.trim().length < 400) {
    return donnees.trim();
  }
  if (donnees && typeof donnees === 'object') {
    const objet = donnees as Record<string, unknown>;
    for (const cle of ['message', 'detail']) {
      const valeur = objet[cle];
      if (typeof valeur === 'string' && valeur.trim()) return valeur.trim();
    }
  }
  return messageParDefaut(status);
}

// ─── Requête ─────────────────────────────────────────────────────────────────
export async function requete<T>(chemin: string, options: OptionsRequete = {}): Promise<T> {
  const { methode = 'GET', corps, sansRenouvellement = false } = options;
  const jeton = await stockage.lire(SECURE_STORE_KEYS.ACCESS_TOKEN);

  const entetes: Record<string, string> = { Accept: 'application/json' };
  if (corps !== undefined) entetes['Content-Type'] = 'application/json';
  if (jeton) entetes.Authorization = `Bearer ${jeton}`;

  const controleur = new AbortController();
  const minuterie = setTimeout(() => controleur.abort(), DELAI_REQUETE_MS);

  let reponse: Response;
  try {
    reponse = await fetch(`${adresseActive}${chemin}`, {
      method: methode,
      headers: entetes,
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
      signal: controleur.signal,
    });
    if (useNetworkStore.getState().isOffline) useNetworkStore.getState().setOffline(false);
  } catch (erreur) {
    const expire = erreur instanceof Error && erreur.name === 'AbortError';
    if (!expire) useNetworkStore.getState().setOffline(true);
    throw new ApiError(
      0,
      expire ? 'DELAI_DEPASSE' : 'RESEAU',
      expire
        ? 'Le serveur ne répond pas. Il se réveille peut-être (hébergement gratuit) : réessayez dans une minute.'
        : 'Impossible de joindre le serveur. Vérifiez votre connexion Internet.'
    );
  } finally {
    clearTimeout(minuterie);
  }

  if (reponse.status === 401 && !sansRenouvellement && jeton) {
    const nouveauJeton = await renouvelerJeton();
    if (nouveauJeton) return requete<T>(chemin, { ...options, sansRenouvellement: true });
  }

  const texte = await reponse.text();
  let donnees: unknown = null;
  if (texte) {
    try {
      donnees = JSON.parse(texte);
    } catch {
      donnees = texte;
    }
  }

  if (!reponse.ok) {
    throw new ApiError(reponse.status, `HTTP_${reponse.status}`, extraireMessage(donnees, reponse.status));
  }

  // Certaines réponses 200 portent un échec métier : { success: false, message } ou { eligible: false, message }
  if (donnees && typeof donnees === 'object' && (donnees as { success?: unknown }).success === false) {
    throw new ApiError(reponse.status, 'ECHEC_METIER', extraireMessage(donnees, 400));
  }

  return (reponse.status === 204 ? null : donnees) as T;
}
