import { COLORS } from '@/src/constants';
import type {
  PositionTitle,
  Member,
  PaymentReason,
  Role,
  RepaymentStatus,
  DisbursementStatus,
  PaymentStatus,
} from '@/src/api/types';

export interface Chip {
  label: string;
  color: string;
  background: string;
}

const PENDING_TONE = { color: '#92400E', background: '#FEF3C7' };
const SUCCESS_TONE = { color: '#065F46', background: '#D1FAE5' };
const FAILURE_TONE = { color: '#991B1B', background: '#FEE2E2' };
const NEUTRAL_TONE = { color: COLORS.gray[700], background: COLORS.gray[100] };

export const ROLE_LABELS: Record<Role, string> = {
  MEMBRE: 'Membre',
  SECRETAIRE_GENERAL: 'Secrétaire général',
  TRESORIER: 'Trésorier',
  PRESIDENT: 'Président',
  COMMISSAIRE_AUX_COMPTES: 'Commissaire aux comptes',
};

export const ROLE_SUMMARIES: Record<PositionTitle, string> = {
  SECRETAIRE_GENERAL: 'Enregistre les membres, examine les demandes et gère les exercices.',
  TRESORIER: "Valide l'argent qui entre et qui sort des caisses.",
  PRESIDENT: 'Suit la santé de la mutuelle et les engagements des membres.',
  COMMISSAIRE_AUX_COMPTES: 'Contrôle les comptes, les flux et les emprunts.',
};

export const PAYMENT_REASON_LABELS: Record<PaymentReason, string> = {
  inscription: 'Inscription',
  epargne: 'Épargne',
  solidarite: 'Solidarité',
  remboursement: 'Remboursement',
};

export function paymentChip(status: PaymentStatus): Chip {
  if (status === 'en_attente') return { label: 'En attente du trésorier', ...PENDING_TONE };
  if (status === 'accepte') return { label: 'Validé', ...SUCCESS_TONE };
  return { label: 'Refusé', ...FAILURE_TONE };
}

export function disbursementChip(status: DisbursementStatus, reason?: string): Chip {
  switch (status) {
    case 'en_attente_secretaire_general':
      return { label: 'Examen par le secrétaire général', ...PENDING_TONE };
    case 'en_attente_tresorier':
      return { label: 'Accord du SG, attente du trésorier', ...PENDING_TONE };
    case 'accepte_par_sg_accepte_par_tr':
      return isLoan(reason)
        ? { label: 'Accordé', ...SUCCESS_TONE }
        : { label: 'Accordé, réception à confirmer', ...SUCCESS_TONE };
    case 'recue_par_membre':
      return { label: 'Reçu par le membre', ...SUCCESS_TONE };
    case 'accepte_par_sg_refuse_par_tr':
      return { label: 'Refusé par le trésorier', ...FAILURE_TONE };
    case 'refuse_par_sg_refuse_par_tr':
    case 'refuse_par_sg_accepte_par_tr':
      return { label: 'Refusé par le secrétaire général', ...FAILURE_TONE };
    default:
      return { label: status, ...NEUTRAL_TONE };
  }
}

export function repaymentChip(status: RepaymentStatus): Chip {
  if (status === 'en_attente_tr') return { label: 'En attente du trésorier', ...PENDING_TONE };
  if (status === 'valide_tr') return { label: 'Validé', ...SUCCESS_TONE };
  return { label: 'Refusé', ...FAILURE_TONE };
}

export function isLoan(reason?: string | null): boolean {
  return reason === 'pret' || reason === 'Emprunt';
}

/** « pret » → Emprunt, « retrait » → Retrait d'épargne, « aide_deces » → Aide : deces. */
export function disbursementLabel(reason: string): string {
  if (isLoan(reason)) return 'Emprunt';
  if (reason === 'retrait') return "Retrait d'épargne";
  if (reason.startsWith('aide_')) return `Aide : ${reason.slice(5).replace(/_/g, ' ')}`;
  return reason;
}

export function isLoanOverdue(loan: { statut: string; dateEcheance: string }): boolean {
  return loan.statut !== 'rembourse' && new Date(loan.dateEcheance).getTime() < Date.now();
}

export function loanChip(loan: { statut: string; dateEcheance: string }): Chip {
  if (loan.statut === 'rembourse') return { label: 'Remboursé', ...SUCCESS_TONE };
  if (isLoanOverdue(loan)) return { label: 'En retard', ...FAILURE_TONE };
  return { label: 'En cours', ...PENDING_TONE };
}

export function fullName(person: { nom: string; prenom?: string | null }): string {
  return `${person.prenom ?? ''} ${person.nom}`.trim();
}

export function initiales(personne: { nom: string; prenom?: string | null }): string {
  const words = fullName(personne).split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((m) => m.charAt(0))
    .join('')
    .toUpperCase();
}

/** « 25 000 », « 25000 » ou « 25.000 » → 25000 ; renvoie NaN si la saisie n'est pas un nombre. */
export function parseAmount(entry: string): number {
  const cleaned = entry.replace(/[\s.  ]/g, '').replace(',', '.');
  if (!cleaned) return NaN;
  return Number(cleaned);
}

/** Situation d'un membre vis-à-vis de ses obligations, pour les listes du bureau. */
export function memberStatus(m: Member): Chip {
  if (!m.compteVerifie) return { label: 'Compte non activé', ...NEUTRAL_TONE };
  if (!m.inscriptionPayee) return { label: 'Inscription due', color: '#991B1B', background: '#FEE2E2' };
  if (Number(m.detteSolidarite) > 0) return { label: 'Solidarité due', color: '#92400E', background: '#FEF3C7' };
  if (Number(m.dette) > 0) return { label: 'Emprunt en cours', color: '#1E3A8A', background: '#DBEAFE' };
  return { label: 'En règle', color: '#065F46', background: '#D1FAE5' };
}
