import { create } from 'zustand';
import { SECURE_STORE_KEYS } from '@/src/constants';
import { storage } from '@/src/lib/storage';
import { clearTokens, saveTokens, onSessionExpired } from '@/src/api/client';
import type { PositionTitle, Member, Position, LoginResponse, Role } from '@/src/api/types';
import { ROUTES } from '@/src/navigation/routes';

export type AccountType = 'member' | 'board';

/**
 * Session ouverte sur le téléphone.
 * Connexion membre : `member` est le membre connecté.
 * Connexion bureau : `position` est le poste (SG, trésorier...) et `member` la personne qui l'occupe.
 */
export interface Session {
  type: AccountType;
  member: Member;
  position: Position | null;
}

type AppStatus = 'initializing' | 'signed-out' | 'signed-in';

interface AuthState {
  status: AppStatus;
  session: Session | null;
  isAuthenticated: boolean;
  isLocked: boolean;

  initialize: () => Promise<void>;
  signInMember: (response: LoginResponse<Member>) => Promise<void>;
  signInBoard: (response: LoginResponse<Position>) => Promise<void>;
  /** Met à jour la copie locale du membre connecté (activation, inscription payée...). */
  updateMember: (member: Member) => Promise<void>;
  logout: () => Promise<void>;
  lock: () => void;
  unlock: () => void;
}

/**
 * Lit une session enregistrée, y compris par une version antérieure à 2.4.0 qui écrivait
 * `membre` / `poste` et les types « membre » / « bureau » : l'utilisateur reste connecté.
 */
function readStoredSession(raw: string): Session | null {
  const stored = JSON.parse(raw) as Record<string, unknown>;
  const member = (stored.member ?? stored.membre) as Member | undefined;
  if (!member?.id) return null;
  const type = stored.type === 'bureau' || stored.type === 'board' ? 'board' : 'member';
  return { type, member, position: ((stored.position ?? stored.poste) as Position | null) ?? null };
}

async function remember(session: Session | null) {
  if (session) await storage.write(SECURE_STORE_KEYS.SESSION, JSON.stringify(session));
  else await storage.clear(SECURE_STORE_KEYS.SESSION);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'initializing',
  session: null,
  isAuthenticated: false,
  isLocked: false,

  initialize: async () => {
    try {
      const raw = await storage.read(SECURE_STORE_KEYS.SESSION);
      const session = raw ? readStoredSession(raw) : null;
      if (session?.member?.id) {
        set({ status: 'signed-in', session, isAuthenticated: true });
        return;
      }
    } catch {
      // session illisible : on repart de zéro
    }
    set({ status: 'signed-out', session: null, isAuthenticated: false });
  },

  signInMember: async (response) => {
    const session: Session = { type: 'member', member: response.data, position: null };
    await saveTokens(response.token, response.refreshToken);
    await remember(session);
    set({ status: 'signed-in', session, isAuthenticated: true, isLocked: false });
  },

  signInBoard: async (response) => {
    const session: Session = { type: 'board', member: response.data.membre, position: response.data };
    await saveTokens(response.token, response.refreshToken);
    await remember(session);
    set({ status: 'signed-in', session, isAuthenticated: true, isLocked: false });
  },

  updateMember: async (member) => {
    const current = get().session;
    if (!current || current.member.id !== member.id) return;
    const session: Session = { ...current, member };
    // L'état d'abord : les gardes de navigation lisent la session sans attendre l'écriture sur disque.
    set({ session });
    await remember(session);
  },

  logout: async () => {
    await clearTokens();
    await remember(null);
    set({ status: 'signed-out', session: null, isAuthenticated: false, isLocked: false });
  },

  lock: () => set({ isLocked: true }),
  unlock: () => set({ isLocked: false }),
}));

// Jeton de renouvellement refusé : on ferme la session.
onSessionExpired(() => {
  void useAuthStore.getState().logout();
});

// ─── Sélecteurs ──────────────────────────────────────────────────────────────

export const useSession = () => useAuthStore((s) => s.session);

export function roleOf(session: Session | null): Role | null {
  if (!session) return null;
  return session.type === 'member' ? 'MEMBRE' : (session.position?.intitule ?? null);
}

export const useRole = (): Role | null => useAuthStore((s) => roleOf(s.session));

export const usePositionTitle = (): PositionTitle | null =>
  useAuthStore((s) => (s.session?.type === 'board' ? (s.session.position?.intitule ?? null) : null));

/** Identifiant du membre connecté (ou du membre occupant le poste). */
export const useMemberId = (): string | null => useAuthStore((s) => s.session?.member.id ?? null);

/** Écran d'arrivée selon le type de compte et l'avancement du membre. */
export function homeRouteFor(session: Session | null): string {
  if (!session) return ROUTES.auth.signIn;
  if (session.type === 'board') return ROUTES.board.dashboard;
  if (!session.member.compteVerifie) return ROUTES.member.activation;
  if (!session.member.inscriptionPayee) return ROUTES.member.registration;
  return ROUTES.member.home;
}
