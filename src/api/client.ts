import { REQUEST_TIMEOUT_MS, SECURE_STORE_KEYS } from '@/src/constants';
import { SERVER_URLS } from '@/src/config/environment';
import { ROUTES_API } from './routes';
import { storage } from '@/src/lib/storage';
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

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Message à montrer à l'utilisateur, quelle que soit la forme de l'erreur. */
export function describeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Une erreur inattendue est survenue.';
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  method?: HttpMethod;
  payload?: unknown;
  /** Ne pas tenter de renouveler le jeton (connexion, renouvellement lui-même). */
  skipRefresh?: boolean;
}

// ─── Session expirée ─────────────────────────────────────────────────────────
// Le magasin de session s'abonne ici pour déconnecter l'utilisateur quand le
// renouvellement du jeton échoue (sans dépendance circulaire entre modules).
let sessionExpiredListener: (() => void) | null = null;

export function onSessionExpired(listener: () => void): void {
  sessionExpiredListener = listener;
}

export async function saveTokens(access?: string, renewal?: string): Promise<void> {
  if (access) await storage.write(SECURE_STORE_KEYS.ACCESS_TOKEN, access);
  if (renewal) await storage.write(SECURE_STORE_KEYS.REFRESH_TOKEN, renewal);
}

export async function clearTokens(): Promise<void> {
  await storage.clear(SECURE_STORE_KEYS.ACCESS_TOKEN);
  await storage.clear(SECURE_STORE_KEYS.REFRESH_TOKEN);
}

// ─── Renouvellement du jeton d'accès ─────────────────────────────────────────
let pendingRefresh: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (pendingRefresh) return pendingRefresh;

  pendingRefresh = (async () => {
    const refreshTokenValue = await storage.read(SECURE_STORE_KEYS.REFRESH_TOKEN);
    if (!refreshTokenValue) return null;
    try {
      const response = await fetch(`${activeUrl}${ROUTES_API.auth}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: refreshTokenValue }),
      });
      if (!response.ok) {
        await clearTokens();
        sessionExpiredListener?.();
        return null;
      }
      const responseData = (await response.json()) as { token?: string; refreshToken?: string };
      if (!responseData.token) return null;
      await saveTokens(responseData.token, responseData.refreshToken);
      return responseData.token;
    } catch {
      return null;
    }
  })().finally(() => {
    pendingRefresh = null;
  });

  return pendingRefresh;
}

// ─── Adresse du serveur ──────────────────────────────────────────────────────
// La liste vient de EXPO_PUBLIC_API_URLS (fichiers .env). En production elle ne contient que
// le serveur en ligne ; en développement, plusieurs ports possibles du back-end local.
// Une adresse choisie dans l'écran de connexion (par exemple l'ordinateur de démonstration)
// remplace cette liste tant qu'elle n'est pas effacée.
let activeUrl = SERVER_URLS[0];
let customUrl: string | null = null;

/** Adresse du serveur utilisée en ce moment (affichée dans l'écran Compte et à la connexion). */
export const activeServerUrl = (): string => activeUrl;

/** Adresse choisie par l'utilisateur, ou null quand l'application suit ses fichiers .env. */
export const customServerUrl = (): string | null => customUrl;

const candidateUrls = (): readonly string[] => (customUrl ? [customUrl] : SERVER_URLS);

/** Relit l'adresse choisie lors d'une session précédente ; appelée au démarrage. */
export async function loadServerSetting(): Promise<void> {
  customUrl = await storage.read(SECURE_STORE_KEYS.SERVER_URL);
  if (customUrl) activeUrl = customUrl;
}

/** « 192.168.1.20:8080/ » -> « http://192.168.1.20:8080 ». */
export function normalizeServerUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

/** Vrai si un serveur Mutuelle répond à cette adresse (sonde de santé, 8 secondes au plus). */
export async function checkServer(url: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(`${url}${ROUTES_API.health}`, { signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Enregistre l'adresse choisie, ou revient aux adresses des fichiers .env avec null. */
export async function setCustomServerUrl(url: string | null): Promise<void> {
  customUrl = url;
  if (url) {
    await storage.write(SECURE_STORE_KEYS.SERVER_URL, url);
    activeUrl = url;
  } else {
    await storage.clear(SECURE_STORE_KEYS.SERVER_URL);
    activeUrl = SERVER_URLS[0];
  }
}

/** Interroge chaque adresse candidate, dans l'ordre, et retient la première qui répond. */
async function probeServers(timeoutMs: number): Promise<boolean> {
  for (const url of candidateUrls()) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${url}${ROUTES_API.health}`, { signal: controller.signal });
      if (response.ok) {
        activeUrl = url;
        return true;
      }
    } catch {
      // adresse injoignable (serveur endormi, port fermé) : on passe à la suivante
    } finally {
      clearTimeout(timer);
    }
  }
  return false;
}

// ─── Réveil du serveur ───────────────────────────────────────────────────────
// L'hébergement gratuit endort le serveur après 15 minutes sans requête ; son
// redémarrage dépasse parfois deux minutes. Avant une connexion, on attend qu'il
// réponde au lieu d'échouer au bout du délai normal d'une requête.
const MAX_WAKE_UP_MS = 180_000;

export async function wakeServer(): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < MAX_WAKE_UP_MS) {
    if (await probeServers(25_000)) return;
    // serveur encore endormi ou réseau coupé : on réessaie
    await new Promise((resolve) => setTimeout(resolve, 4_000));
  }
  throw new ApiError(
    0,
    'REVEIL',
    "Le serveur ne s'est pas réveillé après 3 minutes. Vérifiez votre connexion, puis réessayez."
  );
}

/** Réveil discret dès l'ouverture de l'application, pendant que l'utilisateur saisit son code. */
export function primeServerWakeUp(): void {
  probeServers(REQUEST_TIMEOUT_MS).catch(() => undefined);
}

// ─── Messages par défaut ─────────────────────────────────────────────────────
function defaultMessage(status: number): string {
  if (status === 400) return 'Données refusées par le serveur. Vérifiez les champs saisis.';
  if (status === 401) return 'Session expirée, veuillez vous reconnecter.';
  if (status === 403) return "Votre rôle ne permet pas d'effectuer cette action.";
  if (status === 404) return 'Élément introuvable. Il a peut-être été supprimé.';
  if (status === 409) return 'Cette opération entre en conflit avec une autre, réessayez.';
  if (status >= 500) return 'Le serveur a rencontré une erreur. Réessayez dans un instant.';
  return 'Une erreur est survenue.';
}

/** Le back-end renvoie ses erreurs sous plusieurs formes : objet JSON avec message, texte brut ou rien. */
function extractMessage(responseData: unknown, status: number): string {
  if (typeof responseData === 'string' && responseData.trim() && responseData.trim().length < 400) {
    return responseData.trim();
  }
  if (responseData && typeof responseData === 'object') {
    const obj = responseData as Record<string, unknown>;
    for (const itemKey of ['message', 'detail']) {
      const value = obj[itemKey];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  return defaultMessage(status);
}

// ─── Requête ─────────────────────────────────────────────────────────────────
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', payload, skipRefresh = false } = options;
  const accessToken = await storage.read(SECURE_STORE_KEYS.ACCESS_TOKEN);

  const requestHeaders: Record<string, string> = { Accept: 'application/json' };
  if (payload !== undefined) requestHeaders['Content-Type'] = 'application/json';
  if (accessToken) requestHeaders.Authorization = `Bearer ${accessToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${activeUrl}${path}`, {
      method,
      headers: requestHeaders,
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      signal: controller.signal,
    });
    if (useNetworkStore.getState().isOffline) useNetworkStore.getState().setOffline(false);
  } catch (error) {
    const expired = error instanceof Error && error.name === 'AbortError';
    if (!expired) useNetworkStore.getState().setOffline(true);
    throw new ApiError(
      0,
      expired ? 'DELAI_DEPASSE' : 'RESEAU',
      expired
        ? 'Le serveur ne répond pas. Il se réveille peut-être (hébergement gratuit) : réessayez dans une minute.'
        : 'Impossible de joindre le serveur. Vérifiez votre connexion Internet.'
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401 && !skipRefresh && accessToken) {
    const newToken = await refreshAccessToken();
    if (newToken) return request<T>(path, { ...options, skipRefresh: true });
  }

  const text = await response.text();
  let responseData: unknown = null;
  if (text) {
    try {
      responseData = JSON.parse(text);
    } catch {
      responseData = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, `HTTP_${response.status}`, extractMessage(responseData, response.status));
  }

  // Certaines réponses 200 portent un échec métier : { success: false, message } ou { eligible: false, message }
  if (responseData && typeof responseData === 'object' && (responseData as { success?: unknown }).success === false) {
    throw new ApiError(response.status, 'ECHEC_METIER', extractMessage(responseData, 400));
  }

  return (response.status === 204 ? null : responseData) as T;
}
