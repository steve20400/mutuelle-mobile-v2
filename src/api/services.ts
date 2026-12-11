import { request } from './client';
import { ROUTES_API } from './routes';
import type {
  Eligibility,
  FiscalYear,
  FiscalYearOpening,
  Member,
  NewMember,
  AidSetting,
  GeneralSettings,
  Position,
  Loan,
  PaymentReason,
  Repayment,
  LoginResponse,
  TotalBalance,
  Disbursement,
  Payment,
} from './types';

const post = <T>(path: string, payload?: unknown) => request<T>(path, { method: 'POST', payload });
const put = <T>(path: string, payload: unknown) => request<T>(path, { method: 'PUT', payload });

/** Chaque fonction correspond à une route du back-end ; les adresses de base sont dans ./routes.ts. */
export const api = {
  auth: {
    memberSignIn: (login: string, password: string) =>
      request<LoginResponse<Member>>(`${ROUTES_API.auth}/login-membre`, {
        method: 'POST',
        payload: { login, password },
        skipRefresh: true,
      }),
    boardSignIn: (login: string, password: string) =>
      request<LoginResponse<Position>>(`${ROUTES_API.auth}/login-administration`, {
        method: 'POST',
        payload: { login, password },
        skipRefresh: true,
      }),
  },

  members: {
    list: () => request<Member[]>(ROUTES_API.members),
    profile: (id: string) => request<Member>(`${ROUTES_API.members}/${id}`),
    create: (newValue: NewMember) => post<Member>(ROUTES_API.members, newValue),
    changePassword: (id: string, newPassword: string, currentPassword?: string) =>
      post<LoginResponse<Member>>(`${ROUTES_API.members}/${id}/modifier-mot-de-passe`, {
        nouveauMotDePasse: newPassword,
        ...(currentPassword ? { ancienMotDePasse: currentPassword } : {}),
      }),
    balance: (id: string) => request<TotalBalance>(`${ROUTES_API.members}/${id}/solde-total`),
    disbursements: (id: string) => request<Disbursement[]>(`${ROUTES_API.members}/${id}/sorties`),
    loans: (id: string) => request<Loan[]>(`${ROUTES_API.members}/${id}/prets`),
    aidEligibility: (id: string) => request<Eligibility>(`${ROUTES_API.members}/${id}/eligible-aide`),
    loanEligibility: (id: string) => request<Eligibility>(`${ROUTES_API.members}/${id}/eligible-pret`),
  },

  payments: {
    all: (reason?: PaymentReason) =>
      request<Payment[]>(`${ROUTES_API.payments}${reason ? `?raison=${reason}` : ''}`),
    ofMember: (id: string) => request<Payment[]>(`${ROUTES_API.payments}/membre/${id}`),
    pending: () => request<Payment[]>(`${ROUTES_API.payments}/en-attente`),
    registration: (memberId: string, amount: number) =>
      post<Payment>(`${ROUTES_API.payments}/inscription`, { membreId: memberId, montant: amount }),
    solidarity: (memberId: string, amount: number) =>
      post<Payment>(`${ROUTES_API.payments}/solidarite`, { membreId: memberId, montant: amount }),
    savings: (memberId: string, amount: number) =>
      post<Payment>(`${ROUTES_API.payments}/epargne`, { membreId: memberId, montant: amount }),
    accept: (id: string) => post<Payment>(`${ROUTES_API.payments}/${id}/accepter`),
    reject: (id: string) => post<Payment>(`${ROUTES_API.payments}/${id}/refuser`),
  },

  disbursements: {
    all: () => request<Disbursement[]>(ROUTES_API.disbursements),
    pendingSg: () => request<Disbursement[]>(`${ROUTES_API.disbursements}/en-attente-sg`),
    pendingTr: () => request<Disbursement[]>(`${ROUTES_API.disbursements}/en-attente-tr`),
    requestLoan: (memberId: string, amount: number) =>
      post<Disbursement>(`${ROUTES_API.disbursements}/demande-pret`, { membreId: memberId, montant: amount }),
    requestWithdrawal: (memberId: string, amount: number) =>
      post<Disbursement>(`${ROUTES_API.disbursements}/demande-retrait`, { membreId: memberId, montant: amount }),
    requestAid: (memberId: string, aidType: string) =>
      post<Disbursement>(`${ROUTES_API.disbursements}/demande-aide`, { membreId: memberId, typeAide: aidType }),
    acceptSg: (id: string) => post<Disbursement>(`${ROUTES_API.disbursements}/${id}/accepter-sg`),
    rejectSg: (id: string) => post<Disbursement>(`${ROUTES_API.disbursements}/${id}/refuser-sg`),
    acceptTr: (id: string) => post<Disbursement>(`${ROUTES_API.disbursements}/${id}/accepter-tr`),
    rejectTr: (id: string) => post<Disbursement>(`${ROUTES_API.disbursements}/${id}/refuser-tr`),
    confirmReceipt: (id: string) => post<Disbursement>(`${ROUTES_API.disbursements}/${id}/confirmer-membre`),
  },

  loans: {
    all: () => request<Loan[]>(ROUTES_API.loans),
    repayments: (loanId: string) => request<Repayment[]>(`${ROUTES_API.loans}/${loanId}/remboursements`),
    checkDueDates: () => post<Record<string, unknown>>(`${ROUTES_API.loans}/verifier-echeances`),
    applyPenalty: (loanId: string) =>
      post<LoginResponse<null>>(`${ROUTES_API.loans}/${loanId}/appliquer-penalite`),
  },

  repayments: {
    submit: (loanId: string, amount: number) =>
      post<Repayment>(ROUTES_API.repayments, { pretId: loanId, montant: amount }),
    pending: () => request<Repayment[]>(`${ROUTES_API.repayments}/en-attente`),
    approve: (id: string) => post<Repayment>(`${ROUTES_API.repayments}/${id}/valider`),
    reject: (id: string) => post<Repayment>(`${ROUTES_API.repayments}/${id}/refuser`),
  },

  fiscalYears: {
    list: () => request<FiscalYear[]>(ROUTES_API.fiscalYears),
    /** null quand aucun exercice n'est ouvert (réponse 204). */
    inProgress: () => request<FiscalYear | null>(`${ROUTES_API.fiscalYears}/en-cours`),
    open: (force = false) =>
      post<FiscalYearOpening>(force ? `${ROUTES_API.fiscalYears}/ouvrir-force` : `${ROUTES_API.fiscalYears}/ouvrir`),
    close: () => post<FiscalYear>(`${ROUTES_API.fiscalYears}/cloturer`),
  },

  settings: {
    read: () => request<GeneralSettings>(ROUTES_API.settings),
    edit: (settings: GeneralSettings) => put<GeneralSettings>(ROUTES_API.settings, settings),
  },

  aids: {
    list: () => request<AidSetting[]>(ROUTES_API.aidSettings),
    create: (aidType: string, amount: number) =>
      post<AidSetting>(ROUTES_API.aidSettings, { typeAide: aidType, montant: amount }),
    edit: (aid: AidSetting) => put<AidSetting>(`${ROUTES_API.aidSettings}/${aid.id}`, aid),
    remove: (id: string) => request<unknown>(`${ROUTES_API.aidSettings}/${id}`, { method: 'DELETE' }),
  },

  positions: {
    list: () => request<Position[]>(ROUTES_API.positions),
  },
};
