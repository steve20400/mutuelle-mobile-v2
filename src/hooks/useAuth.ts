import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api } from '@/src/api/services';
import { wakeServer } from '@/src/api/client';
import { clearPIN } from '@/src/hooks/usePIN';
import { useAuthStore, type AccountType } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

interface Credentials {
  type: AccountType;
  login: string;
  password: string;
}

/** Connexion membre (courriel) ou bureau (identifiant du poste), puis création ou saisie du PIN. */
export function useSignIn() {
  const router = useRouter();
  const client = useQueryClient();
  const signInMember = useAuthStore((s) => s.signInMember);
  const signInBoard = useAuthStore((s) => s.signInBoard);

  return useMutation({
    meta: { localError: true },
    mutationFn: async ({ type, login, password: passwordInput }: Credentials) => {
      const identifier = login.trim();
      await wakeServer();
      if (type === 'member') {
        await signInMember(await api.auth.memberSignIn(identifier.toLowerCase(), passwordInput));
      } else {
        await signInBoard(await api.auth.boardSignIn(identifier, passwordInput));
      }
    },
    onSuccess: () => {
      client.clear();
      router.replace(ROUTES.auth.pin);
    },
  });
}

export function useSignOut() {
  const router = useRouter();
  const client = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  return async () => {
    await logout();
    client.clear();
    router.replace(ROUTES.auth.signIn);
  };
}

/** PIN oublié : on efface le PIN et la session, l'utilisateur se reconnecte et en crée un nouveau. */
export function useForgotPIN() {
  const signOut = useSignOut();
  return async () => {
    await clearPIN();
    await signOut();
  };
}
