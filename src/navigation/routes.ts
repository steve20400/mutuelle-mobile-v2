/**
 * Table des routes de l'application (l'équivalent du fichier de routes de Vue Router).
 *
 * expo-router crée un écran pour chaque fichier du dossier app/ : l'arborescence décide
 * de l'adresse. Ce fichier est le seul endroit où ces adresses sont écrites ; les écrans,
 * les redirections et les boutons de navigation passent tous par ROUTES.
 * Ajouter un écran : créer son fichier dans app/, puis l'inscrire dans la bonne section.
 *
 * Les dossiers entre parenthèses sont des groupes qui n'apparaissent pas dans l'adresse :
 * (auth) connexion, (member) espace membre, (board) espace du bureau,
 * (tabs) écrans affichés dans la barre d'onglets.
 *
 * Les adresses des appels au serveur sont dans src/api/routes.ts.
 */
export const ROUTES = {
  // ---------------------------------------------------------------------------
  // 1. Entrée de l'application et compte
  // ---------------------------------------------------------------------------
  /** Aiguillage au lancement : connexion, code PIN ou espace de l'utilisateur. */
  root: '/',
  /** Profil, mot de passe, code PIN et déconnexion (commun aux deux espaces). */
  account: '/account',

  // ---------------------------------------------------------------------------
  // 2. Authentification
  // ---------------------------------------------------------------------------
  auth: {
    signIn: '/(auth)/login',
    /** Déverrouillage par code PIN quand une session est déjà enregistrée. */
    pin: '/(auth)/pin',
  },

  // ---------------------------------------------------------------------------
  // 3. Espace membre
  // ---------------------------------------------------------------------------
  member: {
    /** Première connexion : remplacement du mot de passe provisoire. */
    activation: '/(member)/activate',
    /** Paiement de l'inscription, exigé avant d'accéder aux onglets. */
    registration: '/(member)/registration',
    home: '/(member)/(tabs)/home',
    payments: '/(member)/(tabs)/payments',
    requests: '/(member)/(tabs)/requests',
    loans: '/(member)/(tabs)/loans',
  },

  // ---------------------------------------------------------------------------
  // 4. Espace du bureau (secrétaire général, trésorier, président, commissaire)
  // ---------------------------------------------------------------------------
  board: {
    dashboard: '/(board)/(tabs)/dashboard',
    members: '/(board)/(tabs)/members',
    payments: '/(board)/(tabs)/payments',
    disbursements: '/(board)/(tabs)/disbursements',
    loans: '/(board)/(tabs)/loans',
    /** Exercices, paramètres et postes : secrétaire général uniquement. */
    management: '/(board)/(tabs)/management',
    newMember: '/(board)/new-member',
    /** Fiche d'un membre : s'utilise avec ficheMembre(id). */
    profile: '/(board)/member/[id]',
  },
} as const;

/** Fiche d'un membre, prête à passer à router.push ou router.replace. */
export const memberProfile = (id: string) => ({ pathname: ROUTES.board.profile, params: { id } });
