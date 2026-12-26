import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { useToastStore } from '@/src/store/toastStore';
import { isAlreadyProcessed, isApiError } from '@/src/api/client';

// ─── De-duplication ───────────────────────────────────────────────────────────
// Évite d'afficher 10 toasts identiques quand 10 requêtes parallèles échouent.
let _lastMsg = '';
let _lastTime = 0;
const DEDUP_MS = 3_000;

function showError(message: string) {
  const now = Date.now();
  if (message === _lastMsg && now - _lastTime < DEDUP_MS) return;
  _lastMsg = message;
  _lastTime = now;
  useToastStore.getState().show({ type: 'error', message, duration: 5000 });
}

/** Message neutre : l'opération a abouti, simplement pas par cet utilisateur-ci. */
function showAlreadyProcessed() {
  useToastStore.getState().show({
    type: 'info',
    message: "Cette opération vient d'être traitée. La liste est à jour.",
    duration: 4000,
  });
}

function handleError(error: unknown) {
  if (!isApiError(error)) {
    showError('Une erreur inattendue est survenue');
    return;
  }
  // status 0 → erreur réseau, gérée par le NetworkBanner (src/api/client.ts)
  if (error.status === 0) return;
  // 401 → géré par le refresh token silencieusement
  if (error.status === 401) return;
  showError(error.message);
}

// ─── QueryClient ──────────────────────────────────────────────────────────────

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: handleError,
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        // Quelqu'un d'autre a validé la même demande, ou elle avait déjà changé d'état
        // (tâche T0) : ce qui est affiché est périmé, pas faux. On recharge et on le dit
        // sans alarmer, même si l'écran affiche d'ordinaire ses erreurs lui-même.
        if (isAlreadyProcessed(error)) {
          void client.invalidateQueries();
          showAlreadyProcessed();
          return;
        }
        // Une action qui affiche déjà son erreur dans l'écran n'a pas de message en plus.
        // La clé est bien « localError » : c'est celle qu'écrit useAction (src/hooks/useData.ts).
        // Elle était restée « erreurLocale » depuis le passage des identifiants à l'anglais,
        // si bien que ces écrans affichaient leur erreur deux fois.
        if (mutation.meta?.localError) return;
        handleError(error);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 2,  // 2 min
        gcTime: 1000 * 60 * 10,    // 10 min
        retry: (failureCount, error) => {
          // Pas de retry sur les erreurs client (4xx) ni réseau
          if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
          if (isApiError(error) && error.status === 0) return failureCount < 1;
          return failureCount < 2;
        },
        throwOnError: false,
      },
      mutations: {
        // onError retiré ici — géré globalement par MutationCache.onError
      },
    },
  });
  return client;
}

export const queryClient = createQueryClient();
