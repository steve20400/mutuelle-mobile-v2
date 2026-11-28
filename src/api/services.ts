import { requete } from './client';
import type {
  Eligibilite,
  Exercice,
  ExerciceCreation,
  Membre,
  NouveauMembre,
  ParametresAide,
  ParametresGeneraux,
  Poste,
  Pret,
  RaisonVersement,
  Remboursement,
  ReponseConnexion,
  SoldeTotal,
  Sortie,
  Versement,
} from './types';

const post = <T>(chemin: string, corps?: unknown) => requete<T>(chemin, { methode: 'POST', corps });
const put = <T>(chemin: string, corps: unknown) => requete<T>(chemin, { methode: 'PUT', corps });

/** Chaque fonction correspond à une route du back-end (voir README, section « Routes utilisées »). */
export const api = {
  auth: {
    connexionMembre: (login: string, password: string) =>
      requete<ReponseConnexion<Membre>>('/api/auth/login-membre', {
        methode: 'POST',
        corps: { login, password },
        sansRenouvellement: true,
      }),
    connexionBureau: (login: string, password: string) =>
      requete<ReponseConnexion<Poste>>('/api/auth/login-administration', {
        methode: 'POST',
        corps: { login, password },
        sansRenouvellement: true,
      }),
  },

  membres: {
    liste: () => requete<Membre[]>('/api/membres'),
    fiche: (id: string) => requete<Membre>(`/api/membres/${id}`),
    creer: (nouveau: NouveauMembre) => post<Membre>('/api/membres', nouveau),
    modifierMotDePasse: (id: string, nouveauMotDePasse: string, ancienMotDePasse?: string) =>
      post<ReponseConnexion<Membre>>(`/api/membres/${id}/modifier-mot-de-passe`, {
        nouveauMotDePasse,
        ...(ancienMotDePasse ? { ancienMotDePasse } : {}),
      }),
    solde: (id: string) => requete<SoldeTotal>(`/api/membres/${id}/solde-total`),
    sorties: (id: string) => requete<Sortie[]>(`/api/membres/${id}/sorties`),
    prets: (id: string) => requete<Pret[]>(`/api/membres/${id}/prets`),
    eligibiliteAide: (id: string) => requete<Eligibilite>(`/api/membres/${id}/eligible-aide`),
    eligibilitePret: (id: string) => requete<Eligibilite>(`/api/membres/${id}/eligible-pret`),
  },

  versements: {
    tous: (raison?: RaisonVersement) =>
      requete<Versement[]>(`/api/versements${raison ? `?raison=${raison}` : ''}`),
    duMembre: (id: string) => requete<Versement[]>(`/api/versements/membre/${id}`),
    enAttente: () => requete<Versement[]>('/api/versements/en-attente'),
    inscription: (membreId: string, montant: number) =>
      post<Versement>('/api/versements/inscription', { membreId, montant }),
    solidarite: (membreId: string, montant: number) =>
      post<Versement>('/api/versements/solidarite', { membreId, montant }),
    epargne: (membreId: string, montant: number) =>
      post<Versement>('/api/versements/epargne', { membreId, montant }),
    accepter: (id: string) => post<Versement>(`/api/versements/${id}/accepter`),
    refuser: (id: string) => post<Versement>(`/api/versements/${id}/refuser`),
  },

  sorties: {
    toutes: () => requete<Sortie[]>('/api/sorties'),
    enAttenteSg: () => requete<Sortie[]>('/api/sorties/en-attente-sg'),
    enAttenteTr: () => requete<Sortie[]>('/api/sorties/en-attente-tr'),
    demanderPret: (membreId: string, montant: number) =>
      post<Sortie>('/api/sorties/demande-pret', { membreId, montant }),
    demanderRetrait: (membreId: string, montant: number) =>
      post<Sortie>('/api/sorties/demande-retrait', { membreId, montant }),
    demanderAide: (membreId: string, typeAide: string) =>
      post<Sortie>('/api/sorties/demande-aide', { membreId, typeAide }),
    accepterSg: (id: string) => post<Sortie>(`/api/sorties/${id}/accepter-sg`),
    refuserSg: (id: string) => post<Sortie>(`/api/sorties/${id}/refuser-sg`),
    accepterTr: (id: string) => post<Sortie>(`/api/sorties/${id}/accepter-tr`),
    refuserTr: (id: string) => post<Sortie>(`/api/sorties/${id}/refuser-tr`),
    confirmerReception: (id: string) => post<Sortie>(`/api/sorties/${id}/confirmer-membre`),
  },

  prets: {
    tous: () => requete<Pret[]>('/api/prets'),
    remboursements: (pretId: string) => requete<Remboursement[]>(`/api/prets/${pretId}/remboursements`),
    verifierEcheances: () => post<Record<string, unknown>>('/api/prets/verifier-echeances'),
    appliquerPenalite: (pretId: string) =>
      post<ReponseConnexion<null>>(`/api/prets/${pretId}/appliquer-penalite`),
  },

  remboursements: {
    demander: (pretId: string, montant: number) =>
      post<Remboursement>('/api/remboursements', { pretId, montant }),
    enAttente: () => requete<Remboursement[]>('/api/remboursements/en-attente'),
    valider: (id: string) => post<Remboursement>(`/api/remboursements/${id}/valider`),
    refuser: (id: string) => post<Remboursement>(`/api/remboursements/${id}/refuser`),
  },

  exercices: {
    liste: () => requete<Exercice[]>('/api/exercices'),
    /** null quand aucun exercice n'est ouvert (réponse 204). */
    enCours: () => requete<Exercice | null>('/api/exercices/en-cours'),
    ouvrir: (forcer = false) =>
      post<ExerciceCreation>(forcer ? '/api/exercices/ouvrir-force' : '/api/exercices/ouvrir'),
    cloturer: () => post<Exercice>('/api/exercices/cloturer'),
  },

  parametres: {
    lire: () => requete<ParametresGeneraux>('/api/parametres'),
    modifier: (parametres: ParametresGeneraux) => put<ParametresGeneraux>('/api/parametres', parametres),
  },

  aides: {
    liste: () => requete<ParametresAide[]>('/api/aides-parametres'),
    creer: (typeAide: string, montant: number) =>
      post<ParametresAide>('/api/aides-parametres', { typeAide, montant }),
    modifier: (aide: ParametresAide) => put<ParametresAide>(`/api/aides-parametres/${aide.id}`, aide),
    supprimer: (id: string) => requete<unknown>(`/api/aides-parametres/${id}`, { methode: 'DELETE' }),
  },

  postes: {
    liste: () => requete<Poste[]>('/api/postes'),
  },
};
