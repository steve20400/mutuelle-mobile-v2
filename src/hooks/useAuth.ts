import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { api } from '@/src/api/services';
import { reveillerServeur } from '@/src/api/client';
import { clearPIN } from '@/src/hooks/usePIN';
import { useAuthStore, type TypeCompte } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

interface Identifiants {
  type: TypeCompte;
  login: string;
  motDePasse: string;
}

/** Connexion membre (courriel) ou bureau (identifiant du poste), puis création ou saisie du PIN. */
export function useConnexion() {
  const router = useRouter();
  const client = useQueryClient();
  const connecterMembre = useAuthStore((s) => s.connecterMembre);
  const connecterBureau = useAuthStore((s) => s.connecterBureau);

  return useMutation({
    meta: { erreurLocale: true },
    mutationFn: async ({ type, login, motDePasse }: Identifiants) => {
      const identifiant = login.trim();
      await reveillerServeur();
      if (type === 'membre') {
        await connecterMembre(await api.auth.connexionMembre(identifiant.toLowerCase(), motDePasse));
      } else {
        await connecterBureau(await api.auth.connexionBureau(identifiant, motDePasse));
      }
    },
    onSuccess: () => {
      client.clear();
      router.replace(ROUTES.auth.pin);
    },
  });
}

export function useDeconnexion() {
  const router = useRouter();
  const client = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  return async () => {
    await logout();
    client.clear();
    router.replace(ROUTES.auth.connexion);
  };
}

/** PIN oublié : on efface le PIN et la session, l'utilisateur se reconnecte et en crée un nouveau. */
export function useForgotPIN() {
  const deconnecter = useDeconnexion();
  return async () => {
    await clearPIN();
    await deconnecter();
  };
}
