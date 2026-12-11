import React, { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/src/components/ui';
import { DecisionButtons, Page, Callout, QueryStatus, Row, Section, Segments, Empty } from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { Loan, Repayment } from '@/src/api/types';
import { useAction, useSettings, usePendingRepayments, useAllLoans } from '@/src/hooks/useData';
import { usePositionTitle } from '@/src/store/authStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDate, formatDateTime } from '@/src/utils/format';
import { fullName, loanChip, isLoanOverdue } from '@/src/utils/labels';

type ViewName = 'repayments' | 'active' | 'overdue' | 'repaid';

export default function Loans() {
  const positionTitle = usePositionTitle();
  const isSg = positionTitle === 'SECRETAIRE_GENERAL';
  const isTr = positionTitle === 'TRESORIER';
  const canCheck = isSg || positionTitle === 'PRESIDENT';

  const loans = useAllLoans();
  const settings = useSettings();
  const repayments = usePendingRepayments(isTr);
  const [view, setView] = useState<ViewName>(isTr ? 'repayments' : 'active');

  const approve = useAction((r: Repayment) => api.repayments.approve(r.id), 'Remboursement validé.');
  const reject = useAction((r: Repayment) => api.repayments.reject(r.id), 'Remboursement refusé.');
  const penalty = useAction((p: Loan) => api.loans.applyPenalty(p.id), 'Pénalité appliquée.');
  const verification = useAction(() => api.loans.checkDueDates(), 'Échéances vérifiées.');

  const list = loans.data ?? [];
  const inProgress = list.filter((p) => p.statut !== 'rembourse' && !isLoanOverdue(p));
  const overdue = list.filter(isLoanOverdue);
  const repaid = list.filter((p) => p.statut === 'rembourse');
  const shown = view === 'overdue' ? overdue : view === 'repaid' ? repaid : inProgress;
  const penaltyAmount = Number(settings.data?.montantPenaliteRetard ?? 0);
  // Même calcul que le serveur : forfait + reste dû × taux d'intérêt des emprunts
  const penaltyRate = Number(settings.data?.tauxInteretEmprunts ?? 0);

  const decideRepayment = async (r: Repayment, agreement: boolean) => {
    const what = `${formatCurrency(r.montant)} de ${fullName(r.pret.membre)}`;
    const ok = await askConfirmation(
      agreement
        ? { title: 'Valider le remboursement', message: `${what}. Confirmez avoir reçu la somme.`, askConfirmation: "J'ai reçu la somme" }
        : { title: 'Refuser le remboursement', message: `${what}. Le membre verra le refus.`, askConfirmation: 'Refuser', destructive: true }
    );
    if (ok) (agreement ? approve : reject).mutate(r);
  };

  const applyPenalty = async (p: Loan) => {
    const ok = await askConfirmation({
      title: 'Appliquer une pénalité de retard',
      message:
        `${fullName(p.membre)} · reste ${formatCurrency(p.montantARembourser)}.\n` +
        `Forfait de retard : ${formatCurrency(penaltyAmount)}\n` +
        `Intérêt sur le reste (${(penaltyRate * 100).toLocaleString('fr-FR')} % de ${formatCurrency(p.montantARembourser)}) : ${formatCurrency(Math.round(Number(p.montantARembourser) * penaltyRate))}\n` +
        `Total ajouté à la dette : ${formatCurrency(penaltyAmount + Math.round(Number(p.montantARembourser) * penaltyRate))}\n` +
        'Attention : chaque confirmation ajoute une nouvelle pénalité.',
      askConfirmation: 'Appliquer',
      destructive: true,
    });
    if (ok) penalty.mutate(p);
  };

  return (
    <Page
      title="Emprunts"
      subtitle={isTr ? 'Remboursements et suivi des emprunts' : 'Suivi des emprunts'}
      refresh={[loans.refetch, settings.refetch, ...(isTr ? [repayments.refetch] : [])]}
    >
      <Segments<ViewName>
        options={[
          ...(isTr ? [{ itemKey: 'repayments' as const, label: 'À valider', count: repayments.data?.length }] : []),
          { itemKey: 'active', label: 'En cours', count: isTr ? undefined : inProgress.length },
          { itemKey: 'overdue', label: 'En retard', count: overdue.length },
          { itemKey: 'repaid', label: 'Remboursés' },
        ]}
        value={view}
        onChange={setView}
      />

      {canCheck && view !== 'repayments' ? (
        <View style={{ gap: 8 }}>
          <Callout text="Le contrôle automatique des échéances tourne à minuit, mais pas quand le serveur gratuit dort. Lancez-le à la main en cas de doute." />
          <Button
            label="Vérifier les échéances maintenant"
            variant="secondary"
            size="sm"
            onPress={() => verification.mutate(undefined)}
            isLoading={verification.isPending}
          />
        </View>
      ) : null}

      {view === 'repayments' ? (
        <Section title="Remboursements déclarés">
          <QueryStatus count={3} request={repayments}>
            {(repayments.data ?? []).length === 0 ? (
              <Empty text="Aucun remboursement à valider." />
            ) : (
              (repayments.data ?? []).map((r) => (
                <Row
                  key={r.id}
                  title={fullName(r.pret.membre)}
                  subtitle={`Déclaré le ${formatDateTime(r.dateRemboursement)} · reste ${formatCurrency(r.pret.montantARembourser)}`}
                  montant={r.montant}
                >
                  <DecisionButtons
                    acceptLabel="Valider"
                    onAccept={() => decideRepayment(r, true)}
                    onReject={() => decideRepayment(r, false)}
                    inProgress={(approve.isPending && approve.variables?.id === r.id) || (reject.isPending && reject.variables?.id === r.id)}
                  />
                </Row>
              ))
            )}
          </QueryStatus>
        </Section>
      ) : (
        <Section title={`${shown.length} emprunt${shown.length > 1 ? 's' : ''}`}>
          <QueryStatus count={4} request={loans}>
            {shown.length === 0 ? (
              <Empty text={view === 'overdue' ? 'Aucun emprunt en retard.' : 'Aucun emprunt dans cette liste.'} />
            ) : (
              shown.map((p) => (
                <Row
                  key={p.id}
                  title={`${fullName(p.membre)} · ${formatCurrency(p.montant)}`}
                  subtitle={`Accordé le ${formatDate(p.datePret)} · échéance ${formatDate(p.dateEcheance)} · reste ${formatCurrency(p.montantARembourser)}`}
                  chip={loanChip(p)}
                >
                  {isSg && view === 'overdue' ? (
                    <Button
                      label="Appliquer la pénalité de retard"
                      variant="danger"
                      size="sm"
                      onPress={() => applyPenalty(p)}
                      isLoading={penalty.isPending && penalty.variables?.id === p.id}
                    />
                  ) : null}
                </Row>
              ))
            )}
          </QueryStatus>
        </Section>
      )}
    </Page>
  );
}
