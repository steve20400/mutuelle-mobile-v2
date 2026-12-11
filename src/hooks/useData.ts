import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/src/api/services';
import { useAuthStore } from '@/src/store/authStore';
import { useToast } from '@/src/store/toastStore';
import type { PaymentReason } from '@/src/api/types';

/**
 * Lectures (useQuery) et actions (useMutation) sur le back-end.
 * Après chaque action réussie, toutes les lectures sont relancées : les caisses, les dettes
 * et les statuts dépendent les uns des autres, et le volume de données reste petit.
 */

const active = (id: string | null | undefined): id is string => !!id;

// ─── Membres ─────────────────────────────────────────────────────────────────
export const useMembers = () => useQuery({ queryKey: ['members'], queryFn: api.members.list });

export const useMember = (id: string | null | undefined) =>
  useQuery({ queryKey: ['member', id], queryFn: () => api.members.profile(id!), enabled: active(id) });

/** Fiche à jour du membre connecté ; la copie gardée dans la session est rafraîchie au passage. */
export function useCurrentMember() {
  const id = useAuthStore((s) => s.session?.member.id ?? null);
  const update = useAuthStore((s) => s.updateMember);
  const request = useMember(id);
  useEffect(() => {
    if (request.data) void update(request.data);
  }, [request.data, update]);
  return request;
}

export const useBalance = (id: string | null | undefined) =>
  useQuery({ queryKey: ['balance', id], queryFn: () => api.members.balance(id!), enabled: active(id) });

export const useMemberDisbursements = (id: string | null | undefined) =>
  useQuery({ queryKey: ['disbursements', 'member', id], queryFn: () => api.members.disbursements(id!), enabled: active(id) });

export const useMemberLoans = (id: string | null | undefined) =>
  useQuery({ queryKey: ['loans', 'member', id], queryFn: () => api.members.loans(id!), enabled: active(id) });

export const useAidEligibility = (id: string | null | undefined) =>
  useQuery({ queryKey: ['eligibility', 'aid', id], queryFn: () => api.members.aidEligibility(id!), enabled: active(id) });

export const useLoanEligibility = (id: string | null | undefined) =>
  useQuery({ queryKey: ['eligibility', 'loan', id], queryFn: () => api.members.loanEligibility(id!), enabled: active(id) });

// ─── Versements ──────────────────────────────────────────────────────────────
export const useMemberPayments = (id: string | null | undefined) =>
  useQuery({ queryKey: ['payments', 'member', id], queryFn: () => api.payments.ofMember(id!), enabled: active(id) });

export const usePendingPayments = (active = true) =>
  useQuery({ queryKey: ['payments', 'pending'], queryFn: api.payments.pending, enabled: active });

export const useAllPayments = (reason?: PaymentReason) =>
  useQuery({ queryKey: ['payments', 'all', reason ?? 'all'], queryFn: () => api.payments.all(reason) });

// ─── Sorties ─────────────────────────────────────────────────────────────────
export const useAllDisbursements = (active = true) =>
  useQuery({ queryKey: ['disbursements', 'all'], queryFn: api.disbursements.all, enabled: active });

export const usePendingDisbursementsSg = (active = true) =>
  useQuery({ queryKey: ['disbursements', 'sg'], queryFn: api.disbursements.pendingSg, enabled: active });

export const usePendingDisbursementsTr = (active = true) =>
  useQuery({ queryKey: ['disbursements', 'tr'], queryFn: api.disbursements.pendingTr, enabled: active });

// ─── Emprunts ────────────────────────────────────────────────────────────────
export const useAllLoans = (active = true) =>
  useQuery({ queryKey: ['loans', 'all'], queryFn: api.loans.all, enabled: active });

export const useLoanRepayments = (loanId: string | null | undefined) =>
  useQuery({
    queryKey: ['repayments', 'loan', loanId],
    queryFn: () => api.loans.repayments(loanId!),
    enabled: active(loanId),
  });

export const usePendingRepayments = (active = true) =>
  useQuery({ queryKey: ['repayments', 'pending'], queryFn: api.repayments.pending, enabled: active });

// ─── Exercice et paramètres ──────────────────────────────────────────────────
export const useCurrentFiscalYear = () =>
  useQuery({ queryKey: ['fiscal-year', 'current'], queryFn: api.fiscalYears.inProgress });

export const useFiscalYears = () => useQuery({ queryKey: ['fiscal-years'], queryFn: api.fiscalYears.list });

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: api.settings.read });

export const useAids = () => useQuery({ queryKey: ['aids'], queryFn: api.aids.list });

// ─── Actions ─────────────────────────────────────────────────────────────────
/**
 * Enveloppe une action du back-end : relance les lectures et affiche un message de réussite.
 * Les erreurs sont affichées par le gestionnaire global (src/lib/queryClient.ts).
 */
export function useAction<V, R>(
  action: (variables: V) => Promise<R>,
  successMessage?: string | ((result: R, variables: V) => string),
  options: { localError?: boolean } = {}
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: action,
    meta: { localError: options.localError ?? false },
    onSuccess: async (result, variables) => {
      await client.invalidateQueries();
      if (successMessage) {
        toast.success(
          typeof successMessage === 'function' ? successMessage(result, variables) : successMessage
        );
      }
    },
  });
}
