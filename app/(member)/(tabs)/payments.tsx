import React, { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Button } from '@/src/components/ui';
import { AmountField, Page, Callout, QueryStatus, Row, Section, Segments, Empty } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { useAction, useCurrentFiscalYear, useCurrentMember, useMemberPayments } from '@/src/hooks/useData';
import { useAuthStore } from '@/src/store/authStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { PAYMENT_REASON_LABELS, parseAmount, paymentChip } from '@/src/utils/labels';

type ViewName = 'savings' | 'solidarity';

export default function MyPayments() {
  const { view: requestedView } = useLocalSearchParams<{ view?: string }>();
  const id = useAuthStore((s) => s.session?.member.id);
  const member = useCurrentMember();
  const payments = useMemberPayments(id);
  const fiscalYear = useCurrentFiscalYear();
  const [view, setView] = useState<ViewName>('savings');
  const [entry, setEntry] = useState('');
  const [errorText, setErrorText] = useState<string>();

  useEffect(() => {
    if (requestedView === 'solidarity' || requestedView === 'savings') setView(requestedView);
  }, [requestedView]);

  const pay = useAction(
    ({ type, montant: amount }: { type: ViewName; montant: number }) =>
      type === 'savings' ? api.payments.savings(id!, amount) : api.payments.solidarity(id!, amount),
    (_r, v) =>
      `Versement de ${formatCurrency(v.montant)} déclaré. Il comptera dès sa validation par le trésorier.`
  );

  const profile = member.data;
  const solidarityDebt = Number(profile?.detteSolidarite ?? 0);
  const pending = (payments.data ?? []).filter((v) => v.statut === 'en_attente');
  const yearClosed = fiscalYear.isSuccess && !fiscalYear.data;

  const changeView = (next: ViewName) => {
    setView(next);
    setEntry('');
    setErrorText(undefined);
  };

  const declare = async () => {
    const amount = parseAmount(entry);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorText('Saisissez un montant supérieur à 0.');
      return;
    }
    if (view === 'solidarity' && amount > solidarityDebt) {
      setErrorText(`Le montant dépasse ce qui reste dû (${formatCurrency(solidarityDebt)}).`);
      return;
    }
    setErrorText(undefined);
    const ok = await askConfirmation({
      title: view === 'savings' ? 'Déclarer un versement d’épargne' : 'Déclarer une cotisation de solidarité',
      message: `Vous déclarez avoir remis ${formatCurrency(amount)} au trésorier. Il validera à réception.`,
    });
    if (!ok) return;
    pay.mutate({ type: view, montant: amount }, { onSuccess: () => setEntry('') });
  };

  return (
    <Page
      title="Mes versements"
      subtitle="Épargne et cotisation de solidarité"
      refresh={[member.refetch, payments.refetch, fiscalYear.refetch]}
    >
      <Segments<ViewName>
        options={[
          { itemKey: 'savings', label: 'Épargne' },
          { itemKey: 'solidarity', label: 'Solidarité' },
        ]}
        value={view}
        onChange={changeView}
      />

      {yearClosed ? (
        <Callout tone="warning" text="Aucun exercice n'est ouvert : les versements reprendront à l'ouverture du prochain exercice." />
      ) : null}

      <QueryStatus count={1} request={member}>
        {view === 'savings' ? (
          <Section title="Verser sur mon épargne">
            <Callout text="Remettez l'argent au trésorier, puis déclarez le montant ici. Votre épargne augmente dès qu'il valide. Elle fixe aussi votre capacité d'emprunt." />
            <AmountField label="Montant versé" value={entry} onChange={setEntry} error={errorText} />
            <Button label="Déclarer le versement" onPress={declare} isLoading={pay.isPending} disabled={yearClosed} />
          </Section>
        ) : (
          <Section title="Payer ma cotisation de solidarité">
            {solidarityDebt <= 0 ? (
              <Callout
                tone="success"
                title="Solidarité entièrement versée"
                text="Votre cotisation de solidarité est réglée pour cet exercice : il n'y a plus rien à verser."
              />
            ) : (
              <Callout
                tone="warning"
                text={`Reste à payer : ${formatCurrency(solidarityDebt)}. Vous pouvez payer en plusieurs fois.`}
              />
            )}
            <AmountField
              label="Montant versé"
              value={solidarityDebt <= 0 ? '' : entry}
              onChange={setEntry}
              error={solidarityDebt <= 0 ? undefined : errorText}
              locked={solidarityDebt <= 0}
              hint={solidarityDebt <= 0 ? 'Saisie fermée : la solidarité est déjà entièrement versée.' : undefined}
            />
            {solidarityDebt > 0 ? (
              <Button
                label={`Tout payer (${formatCurrency(solidarityDebt)})`}
                variant="secondary"
                size="sm"
                onPress={() => setEntry(String(solidarityDebt))}
              />
            ) : null}
            <Button
              label="Déclarer le versement"
              onPress={declare}
              isLoading={pay.isPending}
              disabled={yearClosed || solidarityDebt <= 0}
            />
          </Section>
        )}
      </QueryStatus>

      <Section title={pending.length > 0 ? `Historique (${pending.length} en attente)` : 'Historique'}>
        <QueryStatus count={3} request={payments}>
          {(payments.data ?? []).length === 0 ? (
            <Empty text="Aucun versement pour le moment." />
          ) : (
            (payments.data ?? []).map((v) => (
              <Row
                key={v.id}
                title={PAYMENT_REASON_LABELS[v.raison] ?? v.raison}
                subtitle={formatDateTime(v.dateVersement)}
                montant={v.montant}
                chip={paymentChip(v.statut)}
              />
            ))
          )}
        </QueryStatus>
      </Section>
    </Page>
  );
}
