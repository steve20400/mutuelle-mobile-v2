import { requete } from './client';
import { ROUTES_API } from './routes';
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

/** Chaque fonction correspond à une route du back-end ; les adresses de base sont dans ./routes.ts. */
export const api = {
  auth: {
    connexionMembre: (login: string, password: string) =>
      requete<ReponseConnexion<Membre>>(`${ROUTES_API.auth}/login-membre`, {
        methode: 'POST',
        corps: { login, password },
        sansRenouvellement: true,
      }),
    connexionBureau: (login: string, password: string) =>
      requete<ReponseConnexion<Poste>>(`${ROUTES_API.auth}/login-administration`, {
        methode: 'POST',
        corps: { login, password },
        sansRenouvellement: true,
      }),
  },

  membres: {
    liste: () => requete<Membre[]>(ROUTES_API.membres),
    fiche: (id: string) => requete<Membre>(`${ROUTES_API.membres}/${id}`),
    creer: (nouveau: NouveauMembre) => post<Membre>(ROUTES_API.membres, nouveau),
    modifierMotDePasse: (id: string, nouveauMotDePasse: string, ancienMotDePasse?: string) =>
      post<ReponseConnexion<Membre>>(`${ROUTES_API.membres}/${id}/modifier-mot-de-passe`, {
        nouveauMotDePasse,
        ...(ancienMotDePasse ? { ancienMotDePasse } : {}),
      }),
    solde: (id: string) => requete<SoldeTotal>(`${ROUTES_API.membres}/${id}/solde-total`),
    sorties: (id: string) => requete<Sortie[]>(`${ROUTES_API.membres}/${id}/sorties`),
    prets: (id: string) => requete<Pret[]>(`${ROUTES_API.membres}/${id}/prets`),
    eligibiliteAide: (id: string) => requete<Eligibilite>(`${ROUTES_API.membres}/${id}/eligible-aide`),
    eligibilitePret: (id: string) => requete<Eligibilite>(`${ROUTES_API.membres}/${id}/eligible-pret`),
  },

  versements: {
    tous: (raison?: RaisonVersement) =>
      requete<Versement[]>(`${ROUTES_API.versements}${raison ? `?raison=${raison}` : ''}`),
    duMembre: (id: string) => requete<Versement[]>(`${ROUTES_API.versements}/membre/${id}`),
    enAttente: () => requete<Versement[]>(`${ROUTES_API.versements}/en-attente`),
    inscription: (membreId: string, montant: number) =>
      post<Versement>(`${ROUTES_API.versements}/inscription`, { membreId, montant }),
    solidarite: (membreId: string, montant: number) =>
      post<Versement>(`${ROUTES_API.versements}/solidarite`, { membreId, montant }),
    epargne: (membreId: string, montant: number) =>
      post<Versement>(`${ROUTES_API.versements}/epargne`, { membreId, montant }),
    accepter: (id: string) => post<Versement>(`${ROUTES_API.versements}/${id}/accepter`),
    refuser: (id: string) => post<Versement>(`${ROUTES_API.versements}/${id}/refuser`),
  },

  sorties: {
    toutes: () => requete<Sortie[]>(ROUTES_API.sorties),
    enAttenteSg: () => requete<Sortie[]>(`${ROUTES_API.sorties}/en-attente-sg`),
    enAttenteTr: () => requete<Sortie[]>(`${ROUTES_API.sorties}/en-attente-tr`),
    demanderPret: (membreId: string, montant: number) =>
      post<Sortie>(`${ROUTES_API.sorties}/demande-pret`, { membreId, montant }),
    demanderRetrait: (membreId: string, montant: number) =>
      post<Sortie>(`${ROUTES_API.sorties}/demande-retrait`, { membreId, montant }),
    demanderAide: (membreId: string, typeAide: string) =>
      post<Sortie>(`${ROUTES_API.sorties}/demande-aide`, { membreId, typeAide }),
    accepterSg: (id: string) => post<Sortie>(`${ROUTES_API.sorties}/${id}/accepter-sg`),
    refuserSg: (id: string) => post<Sortie>(`${ROUTES_API.sorties}/${id}/refuser-sg`),
    accepterTr: (id: string) => post<Sortie>(`${ROUTES_API.sorties}/${id}/accepter-tr`),
    refuserTr: (id: string) => post<Sortie>(`${ROUTES_API.sorties}/${id}/refuser-tr`),
    confirmerReception: (id: string) => post<Sortie>(`${ROUTES_API.sorties}/${id}/confirmer-membre`),
  },

  prets: {
    tous: () => requete<Pret[]>(ROUTES_API.prets),
    remboursements: (pretId: string) => requete<Remboursement[]>(`${ROUTES_API.prets}/${pretId}/remboursements`),
    verifierEcheances: () => post<Record<string, unknown>>(`${ROUTES_API.prets}/verifier-echeances`),
    appliquerPenalite: (pretId: string) =>
      post<ReponseConnexion<null>>(`${ROUTES_API.prets}/${pretId}/appliquer-penalite`),
  },

  remboursements: {
    demander: (pretId: string, montant: number) =>
      post<Remboursement>(ROUTES_API.remboursements, { pretId, montant }),
    enAttente: () => requete<Remboursement[]>(`${ROUTES_API.remboursements}/en-attente`),
    valider: (id: string) => post<Remboursement>(`${ROUTES_API.remboursements}/${id}/valider`),
    refuser: (id: string) => post<Remboursement>(`${ROUTES_API.remboursements}/${id}/refuser`),
  },

  exercices: {
    liste: () => requete<Exercice[]>(ROUTES_API.exercices),
    /** null quand aucun exercice n'est ouvert (réponse 204). */
    enCours: () => requete<Exercice | null>(`${ROUTES_API.exercices}/en-cours`),
    ouvrir: (forcer = false) =>
      post<ExerciceCreation>(forcer ? `${ROUTES_API.exercices}/ouvrir-force` : `${ROUTES_API.exercices}/ouvrir`),
    cloturer: () => post<Exercice>(`${ROUTES_API.exercices}/cloturer`),
  },

  parametres: {
    lire: () => requete<ParametresGeneraux>(ROUTES_API.parametres),
    modifier: (parametres: ParametresGeneraux) => put<ParametresGeneraux>(ROUTES_API.parametres, parametres),
  },

  aides: {
    liste: () => requete<ParametresAide[]>(ROUTES_API.aidesParametres),
    creer: (typeAide: string, montant: number) =>
      post<ParametresAide>(ROUTES_API.aidesParametres, { typeAide, montant }),
    modifier: (aide: ParametresAide) => put<ParametresAide>(`${ROUTES_API.aidesParametres}/${aide.id}`, aide),
    supprimer: (id: string) => requete<unknown>(`${ROUTES_API.aidesParametres}/${id}`, { methode: 'DELETE' }),
  },

  postes: {
    liste: () => requete<Poste[]>(ROUTES_API.postes),
  },
};
