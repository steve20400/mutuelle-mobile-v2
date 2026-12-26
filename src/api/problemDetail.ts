/**
 * Lecture des réponses d'erreur du serveur.
 *
 * Depuis la tâche T0, toute erreur de l'API arrive dans la même forme, celle de la norme
 * RFC 9457 : un `code` stable, les `params` qui l'expliquent, un `message` déjà rédigé en
 * français et, pour un refus de validation, le détail `errors` champ par champ. Avant T0,
 * la même erreur pouvait arriver en texte brut, en `{ success: false, message }` ou en page
 * HTML, et l'application devait deviner.
 *
 * Ce fichier ne dépend de rien : c'est ce qui permet de le vérifier dans les tests
 * (`problemDetail.test.mjs`) sans démarrer l'application.
 */

/**
 * Erreur renvoyée par toutes les fonctions d'accès au back-end.
 *
 * `code` est celui du serveur : c'est lui qu'un écran compare, jamais le message, qui peut
 * être reformulé ou traduit. Les erreurs de réseau, qui ne viennent pas du serveur, gardent
 * leurs propres codes (`RESEAU`, `DELAI_DEPASSE`, `REVEIL`) avec un statut 0.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** Valeurs qui accompagnent le code : `max`, `available`, `expected`, `status`... */
  readonly params: Readonly<Record<string, unknown>>;
  /** Avec VALIDATION_FAILED : la raison du refus, champ par champ. */
  readonly fieldErrors?: Readonly<Record<string, string>>;

  constructor(
    status: number,
    code: string,
    message: string,
    details: { params?: Record<string, unknown>; fieldErrors?: Record<string, string> } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.params = details.params ?? {};
    this.fieldErrors = details.fieldErrors;
  }
}

/** Message de repli quand la réponse ne porte aucun texte utilisable. */
export function defaultMessage(status: number): string {
  if (status === 400) return 'Données refusées par le serveur. Vérifiez les champs saisis.';
  if (status === 401) return 'Session expirée, veuillez vous reconnecter.';
  if (status === 403) return "Votre rôle ne permet pas d'effectuer cette action.";
  if (status === 404) return 'Élément introuvable. Il a peut-être été supprimé.';
  if (status === 409) return 'Cette opération entre en conflit avec une autre, réessayez.';
  if (status >= 500) return 'Le serveur a rencontré une erreur. Réessayez dans un instant.';
  return 'Une erreur est survenue.';
}

/**
 * Construit l'erreur à partir du corps de la réponse.
 *
 * Un corps qui n'est pas cet objet-là ne vient pas de notre serveur mais d'un intermédiaire
 * (page d'erreur de l'hébergeur, coupure de passerelle) : son contenu n'est pas montrable à
 * l'utilisateur, on lui préfère le message type du statut.
 */
export function toApiError(responseData: unknown, status: number): ApiError {
  const problem =
    responseData && typeof responseData === 'object' ? (responseData as Record<string, unknown>) : null;

  const text = [problem?.message, problem?.detail].find(
    (value): value is string => typeof value === 'string' && value.trim().length > 0
  );
  const code = typeof problem?.code === 'string' && problem.code ? problem.code : `HTTP_${status}`;
  const params =
    problem?.params && typeof problem.params === 'object' ? (problem.params as Record<string, unknown>) : undefined;

  let fieldErrors: Record<string, string> | undefined;
  if (problem?.errors && typeof problem.errors === 'object') {
    const entries = Object.entries(problem.errors as Record<string, unknown>).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    );
    if (entries.length > 0) fieldErrors = Object.fromEntries(entries);
  }

  return new ApiError(status, code, text?.trim() ?? defaultMessage(status), { params, fieldErrors });
}
