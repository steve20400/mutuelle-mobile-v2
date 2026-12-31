/**
 * Types des objets renvoyés par le back-end (mutuelle-back-v2, Spring Boot).
 * Les montants (BigDecimal) arrivent en nombres, les dates (LocalDateTime) en chaînes ISO sans fuseau.
 */

export type PositionTitle =
  | 'SECRETAIRE_GENERAL'
  | 'TRESORIER'
  | 'PRESIDENT'
  | 'COMMISSAIRE_AUX_COMPTES';

export type Role = 'MEMBRE' | PositionTitle;

export interface Member {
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
  /**
   * Le serveur demande de remplacer le mot de passe (tâche T10) : compte créé, ou mot de passe
   * réinitialisé par le secrétaire général. C'est lui qui décide, jamais l'application.
   */
  doitChangerMotDePasse?: boolean;
  /**
   * Mot de passe provisoire, présent <b>uniquement</b> sur la réponse de la création d'un membre,
   * et rendu une seule fois. Le secrétaire général le transmet ; rien ne le conserve.
   */
  motDePasseProvisoire?: string | null;
  dateCreation: string | null;
  dateDerniereConnexion: string | null;
}

export interface Position {
  id: string;
  intitule: PositionTitle;
  description: string | null;
  login: string;
  dateCreation: string | null;
  dateDerniereConnexion: string | null;
  /** Membre qui occupe le poste. */
  membre: Member;
}

export interface FiscalYear {
  id: string;
  dateOuverture: string;
  dateFermeture: string | null;
  /** « en cours » ou « ferme ». */
  statut: string;
  partInscription: number | null;
  partSolidarite: number | null;
}

export interface FiscalYearOpening {
  exercice: FiscalYear;
  partSolidarite: number;
  partInscription: number;
  montantRenflouementInscription: number;
  montantRenflouementSolidarite: number;
  nbMembresActifs: number;
}

export interface GeneralSettings {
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

export interface AidSetting {
  id: string;
  typeAide: string;
  montant: number;
}

export type PaymentReason = 'inscription' | 'epargne' | 'solidarite' | 'remboursement';
export type PaymentStatus = 'en_attente' | 'accepte' | 'refuse';

export interface Payment {
  id: string;
  montant: number;
  dateVersement: string;
  membre: Member;
  raison: PaymentReason;
  statut: PaymentStatus;
  description: string | null;
}

export type DisbursementStatus =
  | 'en_attente_secretaire_general'
  | 'en_attente_tresorier'
  | 'accepte_par_sg_refuse_par_tr'
  | 'accepte_par_sg_accepte_par_tr'
  | 'refuse_par_sg_accepte_par_tr'
  | 'refuse_par_sg_refuse_par_tr'
  | 'recue_par_membre';

export interface Disbursement {
  id: string;
  montant: number;
  dateSortie: string;
  membre: Member;
  /** « pret », « retrait » ou « aide_<type> ». */
  raison: string;
  statut: DisbursementStatus;
}

export interface Loan {
  id: string;
  montant: number;
  datePret: string;
  membre: Member;
  raison: string | null;
  montantARembourser: number;
  dateEcheance: string;
  /** « rembourse » ou « non rembourse ». */
  statut: string;
  dateRemboursement: string | null;
  listeCreatiers?: Record<string, number>;
}

export type RepaymentStatus = 'en_attente_tr' | 'valide_tr' | 'refuse_tr';

export interface Repayment {
  id: string;
  dateRemboursement: string;
  pret: Loan;
  montant: number;
  statut: RepaymentStatus;
}

export interface TotalBalance {
  epargne: number;
  interet: number;
  soldeTotal: number;
}

export interface Eligibility {
  eligible: boolean;
  message: string;
  montantMaximum?: number | null;
  facteurEmprunt?: number | null;
}

/** Enveloppe des réponses de connexion et de certaines actions. */
export interface LoginResponse<T> {
  success: boolean;
  message: string;
  data: T;
  token?: string;
  refreshToken?: string;
}

export interface NewMember {
  nom: string;
  prenom: string;
  couriel: string;
  telephone: string;
  inscriptionPayee: boolean;
}
