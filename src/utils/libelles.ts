import { COLORS } from '@/src/constants';
import type {
  IntitulePoste,
  Membre,
  RaisonVersement,
  Role,
  StatutRemboursement,
  StatutSortie,
  StatutVersement,
} from '@/src/api/types';

export interface Pastille {
  libelle: string;
  couleur: string;
  fond: string;
}

const ATTENTE = { couleur: '#92400E', fond: '#FEF3C7' };
const SUCCES = { couleur: '#065F46', fond: '#D1FAE5' };
const ECHEC = { couleur: '#991B1B', fond: '#FEE2E2' };
const NEUTRE = { couleur: COLORS.gray[700], fond: COLORS.gray[100] };

export const LIBELLE_ROLE: Record<Role, string> = {
  MEMBRE: 'Membre',
  SECRETAIRE_GENERAL: 'Secrétaire général',
  TRESORIER: 'Trésorier',
  PRESIDENT: 'Président',
  COMMISSAIRE_AUX_COMPTES: 'Commissaire aux comptes',
};

export const RESUME_ROLE: Record<IntitulePoste, string> = {
  SECRETAIRE_GENERAL: 'Enregistre les membres, examine les demandes et gère les exercices.',
  TRESORIER: "Valide l'argent qui entre et qui sort des caisses.",
  PRESIDENT: 'Suit la santé de la mutuelle et les engagements des membres.',
  COMMISSAIRE_AUX_COMPTES: 'Contrôle les comptes, les flux et les emprunts.',
};

export const LIBELLE_RAISON_VERSEMENT: Record<RaisonVersement, string> = {
  inscription: 'Inscription',
  epargne: 'Épargne',
  solidarite: 'Solidarité',
  remboursement: 'Remboursement',
};

export function pastilleVersement(statut: StatutVersement): Pastille {
  if (statut === 'en_attente') return { libelle: 'En attente du trésorier', ...ATTENTE };
  if (statut === 'accepte') return { libelle: 'Validé', ...SUCCES };
  return { libelle: 'Refusé', ...ECHEC };
}

export function pastilleSortie(statut: StatutSortie, raison?: string): Pastille {
  switch (statut) {
    case 'en_attente_secretaire_general':
      return { libelle: 'Examen par le secrétaire général', ...ATTENTE };
    case 'en_attente_tresorier':
      return { libelle: 'Accord du SG, attente du trésorier', ...ATTENTE };
    case 'accepte_par_sg_accepte_par_tr':
      return estPret(raison)
        ? { libelle: 'Accordé', ...SUCCES }
        : { libelle: 'Accordé, réception à confirmer', ...SUCCES };
    case 'recue_par_membre':
      return { libelle: 'Reçu par le membre', ...SUCCES };
    case 'accepte_par_sg_refuse_par_tr':
      return { libelle: 'Refusé par le trésorier', ...ECHEC };
    case 'refuse_par_sg_refuse_par_tr':
    case 'refuse_par_sg_accepte_par_tr':
      return { libelle: 'Refusé par le secrétaire général', ...ECHEC };
    default:
      return { libelle: statut, ...NEUTRE };
  }
}

export function pastilleRemboursement(statut: StatutRemboursement): Pastille {
  if (statut === 'en_attente_tr') return { libelle: 'En attente du trésorier', ...ATTENTE };
  if (statut === 'valide_tr') return { libelle: 'Validé', ...SUCCES };
  return { libelle: 'Refusé', ...ECHEC };
}

export function estPret(raison?: string | null): boolean {
  return raison === 'pret' || raison === 'Emprunt';
}

/** « pret » → Emprunt, « retrait » → Retrait d'épargne, « aide_deces » → Aide : deces. */
export function libelleSortie(raison: string): string {
  if (estPret(raison)) return 'Emprunt';
  if (raison === 'retrait') return "Retrait d'épargne";
  if (raison.startsWith('aide_')) return `Aide : ${raison.slice(5).replace(/_/g, ' ')}`;
  return raison;
}

export function pretEnRetard(pret: { statut: string; dateEcheance: string }): boolean {
  return pret.statut !== 'rembourse' && new Date(pret.dateEcheance).getTime() < Date.now();
}

export function pastillePret(pret: { statut: string; dateEcheance: string }): Pastille {
  if (pret.statut === 'rembourse') return { libelle: 'Remboursé', ...SUCCES };
  if (pretEnRetard(pret)) return { libelle: 'En retard', ...ECHEC };
  return { libelle: 'En cours', ...ATTENTE };
}

export function nomComplet(personne: { nom: string; prenom?: string | null }): string {
  return `${personne.prenom ?? ''} ${personne.nom}`.trim();
}

export function initiales(personne: { nom: string; prenom?: string | null }): string {
  const mots = nomComplet(personne).split(/\s+/).filter(Boolean);
  return mots
    .slice(0, 2)
    .map((m) => m.charAt(0))
    .join('')
    .toUpperCase();
}

/** « 25 000 », « 25000 » ou « 25.000 » → 25000 ; renvoie NaN si la saisie n'est pas un nombre. */
export function lireMontant(saisie: string): number {
  const nettoye = saisie.replace(/[\s.  ]/g, '').replace(',', '.');
  if (!nettoye) return NaN;
  return Number(nettoye);
}

/** Situation d'un membre vis-à-vis de ses obligations, pour les listes du bureau. */
export function situationMembre(m: Membre): Pastille {
  if (!m.compteVerifie) return { libelle: 'Compte non activé', ...NEUTRE };
  if (!m.inscriptionPayee) return { libelle: 'Inscription due', couleur: '#991B1B', fond: '#FEE2E2' };
  if (Number(m.detteSolidarite) > 0) return { libelle: 'Solidarité due', couleur: '#92400E', fond: '#FEF3C7' };
  if (Number(m.dette) > 0) return { libelle: 'Emprunt en cours', couleur: '#1E3A8A', fond: '#DBEAFE' };
  return { libelle: 'En règle', couleur: '#065F46', fond: '#D1FAE5' };
}
