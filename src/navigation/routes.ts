/**
 * Table des routes de l'application (l'équivalent du fichier de routes de Vue Router).
 *
 * expo-router crée un écran pour chaque fichier du dossier app/ : l'arborescence décide
 * de l'adresse. Ce fichier est le seul endroit où ces adresses sont écrites ; les écrans,
 * les redirections et les boutons de navigation passent tous par ROUTES.
 * Ajouter un écran : créer son fichier dans app/, puis l'inscrire dans la bonne section.
 *
 * Les dossiers entre parenthèses sont des groupes qui n'apparaissent pas dans l'adresse :
 * (auth) connexion, (membre) espace membre, (bureau) espace du bureau,
 * (onglets) écrans affichés dans la barre d'onglets.
 *
 * Les adresses des appels au serveur sont dans src/api/routes.ts.
 */
export const ROUTES = {
  // ---------------------------------------------------------------------------
  // 1. Entrée de l'application et compte
  // ---------------------------------------------------------------------------
  /** Aiguillage au lancement : connexion, code PIN ou espace de l'utilisateur. */
  racine: '/',
  /** Profil, mot de passe, code PIN et déconnexion (commun aux deux espaces). */
  compte: '/compte',

  // ---------------------------------------------------------------------------
  // 2. Authentification
  // ---------------------------------------------------------------------------
  auth: {
    connexion: '/(auth)/login',
    /** Déverrouillage par code PIN quand une session est déjà enregistrée. */
    pin: '/(auth)/pin',
  },

  // ---------------------------------------------------------------------------
  // 3. Espace membre
  // ---------------------------------------------------------------------------
  membre: {
    /** Première connexion : remplacement du mot de passe provisoire. */
    activation: '/(membre)/activer',
    /** Paiement de l'inscription, exigé avant d'accéder aux onglets. */
    inscription: '/(membre)/inscription',
    accueil: '/(membre)/(onglets)/accueil',
    versements: '/(membre)/(onglets)/mes-versements',
    demandes: '/(membre)/(onglets)/mes-demandes',
    emprunts: '/(membre)/(onglets)/mes-emprunts',
  },

  // ---------------------------------------------------------------------------
  // 4. Espace du bureau (secrétaire général, trésorier, président, commissaire)
  // ---------------------------------------------------------------------------
  bureau: {
    tableauDeBord: '/(bureau)/(onglets)/tableau-de-bord',
    membres: '/(bureau)/(onglets)/membres',
    versements: '/(bureau)/(onglets)/versements',
    sorties: '/(bureau)/(onglets)/sorties',
    emprunts: '/(bureau)/(onglets)/emprunts',
    /** Exercices, paramètres et postes : secrétaire général uniquement. */
    gestion: '/(bureau)/(onglets)/gestion',
    nouveauMembre: '/(bureau)/nouveau-membre',
    /** Fiche d'un membre : s'utilise avec ficheMembre(id). */
    fiche: '/(bureau)/fiche/[id]',
  },
} as const;

/** Fiche d'un membre, prête à passer à router.push ou router.replace. */
export const ficheMembre = (id: string) => ({ pathname: ROUTES.bureau.fiche, params: { id } });
