/**
 * Codes d'erreur du serveur que l'application traite autrement qu'en affichant le message.
 *
 * Depuis la tâche T0, toute réponse d'erreur du serveur porte un champ `code` stable
 * (voir `taches/T0-socle-securite.md` et, côté serveur, `docs/ERREURS-API.md`). On compare
 * ce code, jamais le texte du message : le texte peut être reformulé ou traduit, le code non.
 *
 * Seuls les codes dont un écran a besoin figurent ici. Les autres sont simplement affichés
 * à partir du message renvoyé ; ils n'ont pas à être recopiés.
 */
export const ERROR_CODE = {
  /** Jeton absent, expiré ou falsifié. Le renouvellement est tenté avant d'arriver ici. */
  unauthenticated: 'UNAUTHENTICATED',
  /** Jeton valide, rôle insuffisant pour la route. */
  forbiddenRole: 'FORBIDDEN_ROLE',
  /** La demande visait un autre compte que celui du jeton : défaut de l'application. */
  forbiddenNotOwner: 'FORBIDDEN_NOT_OWNER',
  /** Deux validations simultanées : une autre personne a traité l'opération la première. */
  alreadyProcessed: 'OPERATION_ALREADY_PROCESSED',
  /** L'opération avait déjà changé d'état avant d'arriver. */
  invalidStatus: 'INVALID_STATUS',
  /** Un ou plusieurs champs du corps sont invalides ; le détail est dans `fieldErrors`. */
  validationFailed: 'VALIDATION_FAILED',
  /** Ouverture d'exercice bloquée par des emprunts en cours : le SG peut passer outre. */
  fiscalYearHasActiveLoans: 'FISCAL_YEAR_HAS_ACTIVE_LOANS',
  /** Adresse courriel déjà prise : à montrer sous le champ, pas en message général. */
  emailAlreadyUsed: 'EMAIL_ALREADY_USED',
} as const;

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];
