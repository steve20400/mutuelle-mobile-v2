import { create } from 'zustand';
import { SECURE_STORE_KEYS } from '@/src/constants';
import { stockage } from '@/src/lib/storage';
import { effacerJetons, enregistrerJetons, surSessionExpiree } from '@/src/api/client';
import type { IntitulePoste, Membre, Poste, ReponseConnexion, Role } from '@/src/api/types';
import { ROUTES } from '@/src/navigation/routes';

export type TypeCompte = 'membre' | 'bureau';

/**
 * Session ouverte sur le téléphone.
 * Connexion membre : `membre` est le membre connecté.
 * Connexion bureau : `poste` est le poste (SG, trésorier...) et `membre` la personne qui l'occupe.
 */
export interface Session {
  type: TypeCompte;
  membre: Membre;
  poste: Poste | null;
}

type Etat = 'initialisation' | 'deconnecte' | 'connecte';

interface AuthState {
  etat: Etat;
  session: Session | null;
  isAuthenticated: boolean;
  isLocked: boolean;

  initialize: () => Promise<void>;
  connecterMembre: (reponse: ReponseConnexion<Membre>) => Promise<void>;
  connecterBureau: (reponse: ReponseConnexion<Poste>) => Promise<void>;
  /** Met à jour la copie locale du membre connecté (activation, inscription payée...). */
  mettreAJourMembre: (membre: Membre) => Promise<void>;
  logout: () => Promise<void>;
  lock: () => void;
  unlock: () => void;
}

async function memoriser(session: Session | null) {
  if (session) await stockage.ecrire(SECURE_STORE_KEYS.SESSION, JSON.stringify(session));
  else await stockage.effacer(SECURE_STORE_KEYS.SESSION);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  etat: 'initialisation',
  session: null,
  isAuthenticated: false,
  isLocked: false,

  initialize: async () => {
    try {
      const brut = await stockage.lire(SECURE_STORE_KEYS.SESSION);
      const session = brut ? (JSON.parse(brut) as Session) : null;
      if (session?.membre?.id) {
        set({ etat: 'connecte', session, isAuthenticated: true });
        return;
      }
    } catch {
      // session illisible : on repart de zéro
    }
    set({ etat: 'deconnecte', session: null, isAuthenticated: false });
  },

  connecterMembre: async (reponse) => {
    const session: Session = { type: 'membre', membre: reponse.data, poste: null };
    await enregistrerJetons(reponse.token, reponse.refreshToken);
    await memoriser(session);
    set({ etat: 'connecte', session, isAuthenticated: true, isLocked: false });
  },

  connecterBureau: async (reponse) => {
    const session: Session = { type: 'bureau', membre: reponse.data.membre, poste: reponse.data };
    await enregistrerJetons(reponse.token, reponse.refreshToken);
    await memoriser(session);
    set({ etat: 'connecte', session, isAuthenticated: true, isLocked: false });
  },

  mettreAJourMembre: async (membre) => {
    const actuelle = get().session;
    if (!actuelle || actuelle.membre.id !== membre.id) return;
    const session: Session = { ...actuelle, membre };
    // L'état d'abord : les gardes de navigation lisent la session sans attendre l'écriture sur disque.
    set({ session });
    await memoriser(session);
  },

  logout: async () => {
    await effacerJetons();
    await memoriser(null);
    set({ etat: 'deconnecte', session: null, isAuthenticated: false, isLocked: false });
  },

  lock: () => set({ isLocked: true }),
  unlock: () => set({ isLocked: false }),
}));

// Jeton de renouvellement refusé : on ferme la session.
surSessionExpiree(() => {
  void useAuthStore.getState().logout();
});

// ─── Sélecteurs ──────────────────────────────────────────────────────────────

export const useSession = () => useAuthStore((s) => s.session);

export function roleDe(session: Session | null): Role | null {
  if (!session) return null;
  return session.type === 'membre' ? 'MEMBRE' : (session.poste?.intitule ?? null);
}

export const useRole = (): Role | null => useAuthStore((s) => roleDe(s.session));

export const useIntitule = (): IntitulePoste | null =>
  useAuthStore((s) => (s.session?.type === 'bureau' ? (s.session.poste?.intitule ?? null) : null));

/** Identifiant du membre connecté (ou du membre occupant le poste). */
export const useMembreId = (): string | null => useAuthStore((s) => s.session?.membre.id ?? null);

/** Écran d'arrivée selon le type de compte et l'avancement du membre. */
export function destinationApresConnexion(session: Session | null): string {
  if (!session) return ROUTES.auth.connexion;
  if (session.type === 'bureau') return ROUTES.bureau.tableauDeBord;
  if (!session.membre.compteVerifie) return ROUTES.membre.activation;
  if (!session.membre.inscriptionPayee) return ROUTES.membre.inscription;
  return ROUTES.membre.accueil;
}
