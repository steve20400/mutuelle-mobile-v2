import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/src/api/services';
import { useAuthStore } from '@/src/store/authStore';
import { useToast } from '@/src/store/toastStore';
import type { RaisonVersement } from '@/src/api/types';

/**
 * Lectures (useQuery) et actions (useMutation) sur le back-end.
 * Après chaque action réussie, toutes les lectures sont relancées : les caisses, les dettes
 * et les statuts dépendent les uns des autres, et le volume de données reste petit.
 */

const actif = (id: string | null | undefined): id is string => !!id;

// ─── Membres ─────────────────────────────────────────────────────────────────
export const useMembres = () => useQuery({ queryKey: ['membres'], queryFn: api.membres.liste });

export const useMembre = (id: string | null | undefined) =>
  useQuery({ queryKey: ['membre', id], queryFn: () => api.membres.fiche(id!), enabled: actif(id) });

/** Fiche à jour du membre connecté ; la copie gardée dans la session est rafraîchie au passage. */
export function useMembreConnecte() {
  const id = useAuthStore((s) => s.session?.membre.id ?? null);
  const mettreAJour = useAuthStore((s) => s.mettreAJourMembre);
  const requete = useMembre(id);
  useEffect(() => {
    if (requete.data) void mettreAJour(requete.data);
  }, [requete.data, mettreAJour]);
  return requete;
}

export const useSolde = (id: string | null | undefined) =>
  useQuery({ queryKey: ['solde', id], queryFn: () => api.membres.solde(id!), enabled: actif(id) });

export const useSortiesDuMembre = (id: string | null | undefined) =>
  useQuery({ queryKey: ['sorties', 'membre', id], queryFn: () => api.membres.sorties(id!), enabled: actif(id) });

export const usePretsDuMembre = (id: string | null | undefined) =>
  useQuery({ queryKey: ['prets', 'membre', id], queryFn: () => api.membres.prets(id!), enabled: actif(id) });

export const useEligibiliteAide = (id: string | null | undefined) =>
  useQuery({ queryKey: ['eligibilite', 'aide', id], queryFn: () => api.membres.eligibiliteAide(id!), enabled: actif(id) });

export const useEligibilitePret = (id: string | null | undefined) =>
  useQuery({ queryKey: ['eligibilite', 'pret', id], queryFn: () => api.membres.eligibilitePret(id!), enabled: actif(id) });

// ─── Versements ──────────────────────────────────────────────────────────────
export const useVersementsDuMembre = (id: string | null | undefined) =>
  useQuery({ queryKey: ['versements', 'membre', id], queryFn: () => api.versements.duMembre(id!), enabled: actif(id) });

export const useVersementsEnAttente = (actif = true) =>
  useQuery({ queryKey: ['versements', 'en-attente'], queryFn: api.versements.enAttente, enabled: actif });

export const useTousVersements = (raison?: RaisonVersement) =>
  useQuery({ queryKey: ['versements', 'tous', raison ?? 'toutes'], queryFn: () => api.versements.tous(raison) });

// ─── Sorties ─────────────────────────────────────────────────────────────────
export const useToutesSorties = (actif = true) =>
  useQuery({ queryKey: ['sorties', 'toutes'], queryFn: api.sorties.toutes, enabled: actif });

export const useSortiesEnAttenteSg = (actif = true) =>
  useQuery({ queryKey: ['sorties', 'sg'], queryFn: api.sorties.enAttenteSg, enabled: actif });

export const useSortiesEnAttenteTr = (actif = true) =>
  useQuery({ queryKey: ['sorties', 'tr'], queryFn: api.sorties.enAttenteTr, enabled: actif });

// ─── Emprunts ────────────────────────────────────────────────────────────────
export const useTousPrets = (actif = true) =>
  useQuery({ queryKey: ['prets', 'tous'], queryFn: api.prets.tous, enabled: actif });

export const useRemboursementsDuPret = (pretId: string | null | undefined) =>
  useQuery({
    queryKey: ['remboursements', 'pret', pretId],
    queryFn: () => api.prets.remboursements(pretId!),
    enabled: actif(pretId),
  });

export const useRemboursementsEnAttente = (actif = true) =>
  useQuery({ queryKey: ['remboursements', 'en-attente'], queryFn: api.remboursements.enAttente, enabled: actif });

// ─── Exercice et paramètres ──────────────────────────────────────────────────
export const useExerciceEnCours = () =>
  useQuery({ queryKey: ['exercice', 'en-cours'], queryFn: api.exercices.enCours });

export const useExercices = () => useQuery({ queryKey: ['exercices'], queryFn: api.exercices.liste });

export const useParametres = () => useQuery({ queryKey: ['parametres'], queryFn: api.parametres.lire });

export const useAides = () => useQuery({ queryKey: ['aides'], queryFn: api.aides.liste });

// ─── Actions ─────────────────────────────────────────────────────────────────
/**
 * Enveloppe une action du back-end : relance les lectures et affiche un message de réussite.
 * Les erreurs sont affichées par le gestionnaire global (src/lib/queryClient.ts).
 */
export function useAction<V, R>(
  action: (variables: V) => Promise<R>,
  messageReussite?: string | ((resultat: R, variables: V) => string),
  options: { erreurLocale?: boolean } = {}
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: action,
    meta: { erreurLocale: options.erreurLocale ?? false },
    onSuccess: async (resultat, variables) => {
      await client.invalidateQueries();
      if (messageReussite) {
        toast.success(
          typeof messageReussite === 'function' ? messageReussite(resultat, variables) : messageReussite
        );
      }
    },
  });
}
