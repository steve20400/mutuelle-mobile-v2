import React, { useState } from 'react';
import { Page, DecisionButtons, Callout, QueryStatus, Row, Section, Segments, Empty } from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { PaymentReason, Payment } from '@/src/api/types';
import { useAction, useAllPayments, usePendingPayments } from '@/src/hooks/useData';
import { usePositionTitle } from '@/src/store/authStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { PAYMENT_REASON_LABELS, fullName, paymentChip } from '@/src/utils/labels';

type ViewName = 'to-approve' | 'history';
type Filter = 'all' | PaymentReason;

/** Argent qui entre : le trésorier valide, le président et le commissaire consultent. */
export default function Payments() {
  const isTr = usePositionTitle() === 'TRESORIER';
  const pending = usePendingPayments(isTr);
  const [view, setView] = useState<ViewName>(isTr ? 'to-approve' : 'history');
  const [filter, setFilter] = useState<Filter>('all');
  const history = useAllPayments(filter === 'all' ? undefined : filter);

  const accept = useAction((v: Payment) => api.payments.accept(v.id), (_r, v) => `Versement de ${formatCurrency(v.montant)} validé.`);
  const reject = useAction((v: Payment) => api.payments.reject(v.id), 'Versement refusé.');
  const busy = accept.isPending || reject.isPending;

  const decide = async (v: Payment, agreement: boolean) => {
    const who = fullName(v.membre);
    const what = `${PAYMENT_REASON_LABELS[v.raison] ?? v.raison} de ${formatCurrency(v.montant)}`;
    const ok = await askConfirmation(
      agreement
        ? {
            title: 'Valider le versement',
            message: `${what} déclaré par ${who}. Confirmez que vous avez bien reçu cette somme : elle sera ajoutée à la caisse.`,
            askConfirmation: "J'ai reçu la somme",
          }
        : {
            title: 'Refuser le versement',
            message: `${what} déclaré par ${who}. Le membre verra que sa déclaration a été refusée.`,
            askConfirmation: 'Refuser',
            destructive: true,
          }
    );
    if (ok) (agreement ? accept : reject).mutate(v);
  };

  return (
    <Page
      title="Versements"
      subtitle={isTr ? 'Valider les sommes reçues' : 'Historique des entrées'}
      refresh={[...(isTr ? [pending.refetch] : []), history.refetch]}
    >
      {isTr ? (
        <Segments<ViewName>
          options={[
            { itemKey: 'to-approve', label: 'À valider', count: pending.data?.length },
            { itemKey: 'history', label: 'Historique' },
          ]}
          value={view}
          onChange={setView}
        />
      ) : null}

      {isTr && view === 'to-approve' ? (
        <Section title="Déclarations en attente">
          <Callout text="Validez seulement les sommes que vous avez réellement reçues. Les plus anciennes sont en bas." />
          <QueryStatus count={3} request={pending}>
            {(pending.data ?? []).length === 0 ? (
              <Empty text="Aucun versement à valider. Tout est à jour." />
            ) : (
              (pending.data ?? []).map((v) => (
                <Row
                  key={v.id}
                  title={`${PAYMENT_REASON_LABELS[v.raison] ?? v.raison} · ${fullName(v.membre)}`}
                  subtitle={`Déclaré le ${formatDateTime(v.dateVersement)}`}
                  montant={v.montant}
                >
                  <DecisionButtons
                    acceptLabel="Valider"
                    onAccept={() => decide(v, true)}
                    onReject={() => decide(v, false)}
                    inProgress={busy && (accept.variables?.id === v.id || reject.variables?.id === v.id)}
                  />
                </Row>
              ))
            )}
          </QueryStatus>
        </Section>
      ) : (
        <Section title="Historique des versements">
          <Segments<Filter>
            options={[
              { itemKey: 'all', label: 'Tous' },
              { itemKey: 'epargne', label: 'Épargne' },
              { itemKey: 'solidarite', label: 'Solidarité' },
              { itemKey: 'inscription', label: 'Inscription' },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <QueryStatus count={5} request={history}>
            {(history.data ?? []).length === 0 ? (
              <Empty text="Aucun versement." />
            ) : (
              (history.data ?? []).map((v) => (
                <Row
                  key={v.id}
                  title={`${PAYMENT_REASON_LABELS[v.raison] ?? v.raison} · ${fullName(v.membre)}`}
                  subtitle={formatDateTime(v.dateVersement)}
                  montant={v.montant}
                  chip={paymentChip(v.statut)}
                />
              ))
            )}
          </QueryStatus>
        </Section>
      )}
    </Page>
  );
}
