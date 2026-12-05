/**
 * Types des objets renvoyés par le back-end (mutuelle-back-v2, Spring Boot).
 * Les montants (BigDecimal) arrivent en nombres, les dates (LocalDateTime) en chaînes ISO sans fuseau.
 */

export type IntitulePoste =
  | 'SECRETAIRE_GENERAL'
  | 'TRESORIER'
  | 'PRESIDENT'
  | 'COMMISSAIRE_AUX_COMPTES';

export type Role = 'MEMBRE' | IntitulePoste;

export interface Membre {
  id: string;
  nom: string;
  prenom: string | null;
  couriel: string;
  telephone: string;
  photo: string | null;
  compteVerifie: boolean;
  inscriptionPayee: boolean;
  solidaritePayee: boolean;
  detteSolidarite: number;
  detteInscription: number;
  epargne: number;
  interet: number;
  /** Reste à rembourser sur les emprunts en cours. */
  dette: number;
  /** « a jour » ou autre état calculé par le back-end. */
  etat: string;
  dateCreation: string | null;
  dateDerniereConnexion: string | null;
}

export interface Poste {
  id: string;
  intitule: IntitulePoste;
  description: string | null;
  login: string;
  dateCreation: string | null;
  dateDerniereConnexion: string | null;
  /** Membre qui occupe le poste. */
  membre: Membre;
}

export interface Exercice {
  id: string;
  dateOuverture: string;
  dateFermeture: string | null;
  /** « en cours » ou « ferme ». */
  statut: string;
  partInscription: number | null;
  partSolidarite: number | null;
}

export interface ExerciceCreation {
  exercice: Exercice;
  partSolidarite: number;
  partInscription: number;
  montantRenflouementInscription: number;
  montantRenflouementSolidarite: number;
  nbMembresActifs: number;
}

export interface ParametresGeneraux {
  id: string;
  montantInscription: number;
  mensualiteRenflouement: number;
  nbMoisRenflouement: number;
  complementRenflouement: number;
  forfaitRenflouement: number;
  montantSolidarite: number;
  /** Taux décimal : 0.03 pour 3 %. */
  tauxInteretEmprunts: number;
  montantPenaliteRetard: number;
  facteurEmprunt: number;
  dureeMaximaleEmprunt: number;
  caisseInscriptions: number;
  caisseSolidarites: number;
  caisseEpargnes: number;
  montantRenflouementInscription?: number;
}

export interface ParametresAide {
  id: string;
  typeAide: string;
  montant: number;
}

export type RaisonVersement = 'inscription' | 'epargne' | 'solidarite' | 'remboursement';
export type StatutVersement = 'en_attente' | 'accepte' | 'refuse';

export interface Versement {
  id: string;
  montant: number;
  dateVersement: string;
  membre: Membre;
  raison: RaisonVersement;
  statut: StatutVersement;
  description: string | null;
}

export type StatutSortie =
  | 'en_attente_secretaire_general'
  | 'en_attente_tresorier'
  | 'accepte_par_sg_refuse_par_tr'
  | 'accepte_par_sg_accepte_par_tr'
  | 'refuse_par_sg_accepte_par_tr'
  | 'refuse_par_sg_refuse_par_tr'
  | 'recue_par_membre';

export interface Sortie {
  id: string;
  montant: number;
  dateSortie: string;
  membre: Membre;
  /** « pret », « retrait » ou « aide_<type> ». */
  raison: string;
  statut: StatutSortie;
}

export interface Pret {
  id: string;
  montant: number;
  datePret: string;
  membre: Membre;
  raison: string | null;
  montantARembourser: number;
  dateEcheance: string;
  /** « rembourse » ou « non rembourse ». */
  statut: string;
  dateRemboursement: string | null;
  listeCreatiers?: Record<string, number>;
}

export type StatutRemboursement = 'en_attente_tr' | 'valide_tr' | 'refuse_tr';

export interface Remboursement {
  id: string;
  dateRemboursement: string;
  pret: Pret;
  montant: number;
  statut: StatutRemboursement;
}

export interface SoldeTotal {
  epargne: number;
  interet: number;
  soldeTotal: number;
}

export interface Eligibilite {
  eligible: boolean;
  message: string;
  montantMaximum?: number | null;
  facteurEmprunt?: number | null;
}

/** Enveloppe des réponses de connexion et de certaines actions. */
export interface ReponseConnexion<T> {
  success: boolean;
  message: string;
  data: T;
  token?: string;
  refreshToken?: string;
}

export interface NouveauMembre {
  nom: string;
  prenom: string;
  couriel: string;
  telephone: string;
  inscriptionPayee: boolean;
}
