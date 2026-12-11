import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/src/components/ui';
import {
  AmountField,
  Page,
  Callout,
  QueryStatus,
  Row,
  Section,
  Segments,
  Empty,
  type DisplayableQuery,
} from '@/src/components/kit';
import type { Disbursement } from '@/src/api/types';
import { api } from '@/src/api/services';
import { COLORS } from '@/src/constants';
import {
  useAction,
  useAids,
  useAidEligibility,
  useCurrentMember,
  useSettings,
  useMemberDisbursements,
} from '@/src/hooks/useData';
import { useAuthStore } from '@/src/store/authStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { isLoan, disbursementLabel, parseAmount, disbursementChip } from '@/src/utils/labels';

type ViewName = 'aid' | 'withdrawal' | 'tracking';

export default function MyRequests() {
  const { view: requestedView } = useLocalSearchParams<{ view?: string }>();
  const id = useAuthStore((s) => s.session?.member.id);
  const member = useCurrentMember();
  const disbursements = useMemberDisbursements(id);
  const [view, setView] = useState<ViewName>('aid');

  useEffect(() => {
    if (requestedView === 'aid' || requestedView === 'withdrawal' || requestedView === 'tracking') setView(requestedView);
  }, [requestedView]);

  const myDisbursements = (disbursements.data ?? []).filter((s) => !isLoan(s.raison));
  const toConfirm = myDisbursements.filter((s) => s.statut === 'accepte_par_sg_accepte_par_tr').length;

  return (
    <Page
      title="Aides et retraits"
      subtitle="Solidarité entre membres et retrait d'épargne"
      refresh={[member.refetch, disbursements.refetch]}
    >
      <Segments<ViewName>
        options={[
          { itemKey: 'aid', label: 'Aide' },
          { itemKey: 'withdrawal', label: 'Retrait' },
          { itemKey: 'tracking', label: 'Suivi', count: toConfirm },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'aid' ? <AidRequest memberId={id} /> : null}
      {view === 'withdrawal' ? <WithdrawalRequest memberId={id} savings={Number(member.data?.epargne ?? 0)} /> : null}
      {view === 'tracking' ? <Tracking request={disbursements} disbursements={myDisbursements} /> : null}
    </Page>
  );
}

function AidRequest({ memberId }: { memberId?: string }) {
  const eligibility = useAidEligibility(memberId);
  const aids = useAids();
  const [choice, setChoice] = useState<string | null>(null);
  const submit = useAction(
    (aidType: string) => api.disbursements.requestAid(memberId!, aidType),
    "Demande d'aide envoyée au secrétaire général."
  );

  const aid = (aids.data ?? []).find((a) => a.typeAide === choice);

  const send = async () => {
    if (!aid) return;
    const ok = await askConfirmation({
      title: "Demander une aide",
      message: `Aide « ${aid.typeAide} » de ${formatCurrency(aid.montant)}. Le secrétaire général puis le trésorier examineront la demande.`,
      askConfirmation: 'Envoyer la demande',
    });
    if (ok) submit.mutate(aid.typeAide, { onSuccess: () => setChoice(null) });
  };

  return (
    <QueryStatus count={1} request={eligibility}>
      {eligibility.data && !eligibility.data.eligible ? (
        <Callout tone="warning" title="Aide indisponible pour le moment" text={eligibility.data.message} />
      ) : (
        <Section title="Quel événement vous concerne ?">
          <Callout text="Le montant de chaque aide est fixé par le bureau et versé depuis la caisse de solidarité." />
          <QueryStatus count={3} request={aids}>
            {(aids.data ?? []).length === 0 ? (
              <Empty text="Aucun type d'aide n'est encore défini par le bureau." />
            ) : (
              (aids.data ?? []).map((a) => {
                const chosen = a.typeAide === choice;
                return (
                  <TouchableOpacity
                    key={a.id}
                    style={[styles.option, chosen && styles.selectedOption]}
                    onPress={() => setChoice(chosen ? null : a.typeAide)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: chosen }}
                  >
                    <Ionicons
                      name={chosen ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={chosen ? COLORS.primary : COLORS.gray[400]}
                    />
                    <Text style={styles.optionText}>{a.typeAide}</Text>
                    <Text style={styles.amountOption}>{formatCurrency(a.montant)}</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </QueryStatus>
          <Button label="Envoyer la demande" onPress={send} disabled={!aid} isLoading={submit.isPending} />
        </Section>
      )}
    </QueryStatus>
  );
}

function WithdrawalRequest({ memberId, savings }: { memberId?: string; savings: number }) {
  const settings = useSettings();
  const [entry, setEntry] = useState('');
  const [errorText, setErrorText] = useState<string>();
  const submit = useAction(
    (amount: number) => api.disbursements.requestWithdrawal(memberId!, amount),
    'Demande de retrait envoyée au secrétaire général.'
  );
  const factor = settings.data?.facteurEmprunt;

  const send = async () => {
    const amount = parseAmount(entry);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorText('Saisissez un montant supérieur à 0.');
      return;
    }
    if (amount > savings) {
      setErrorText(`Votre épargne disponible est de ${formatCurrency(savings)}.`);
      return;
    }
    setErrorText(undefined);
    const ok = await askConfirmation({
      title: 'Demander un retrait',
      message: `Retrait de ${formatCurrency(amount)} sur votre épargne. Il sera examiné par le secrétaire général puis payé par le trésorier.`,
      askConfirmation: 'Envoyer la demande',
    });
    if (ok) submit.mutate(amount, { onSuccess: () => setEntry('') });
  };

  return (
    <Section title="Retirer de mon épargne">
      <Callout
        tone="info"
        text={`Épargne disponible : ${formatCurrency(savings)}.${factor ? ` Retirer réduit aussi votre capacité d'emprunt (épargne × ${factor}).` : ''}`}
      />
      <AmountField label="Montant à retirer" value={entry} onChange={setEntry} error={errorText} />
      <Button label="Envoyer la demande" onPress={send} isLoading={submit.isPending} disabled={savings <= 0} />
    </Section>
  );
}

function Tracking({
  request,
  disbursements,
}: {
  request: DisplayableQuery;
  disbursements: Disbursement[];
}) {
  const confirmReceipt = useAction(
    (id: string) => api.disbursements.confirmReceipt(id),
    'Réception confirmée. Merci !'
  );

  const onConfirm = async (id: string, amount: number) => {
    const ok = await askConfirmation({
      title: 'Confirmer la réception',
      message: `Confirmez-vous avoir reçu ${formatCurrency(amount)} ?`,
    });
    if (ok) confirmReceipt.mutate(id);
  };

  return (
    <Section title="Mes demandes">
      <QueryStatus count={3} request={request}>
        {disbursements.length === 0 ? (
          <Empty text="Aucune demande d'aide ou de retrait." />
        ) : (
          disbursements.map((s) => (
            <Row
              key={s.id}
              title={disbursementLabel(s.raison)}
              subtitle={formatDate(s.dateSortie)}
              montant={s.montant}
              chip={disbursementChip(s.statut, s.raison)}
            >
              {s.statut === 'accepte_par_sg_accepte_par_tr' ? (
                <View style={{ marginTop: 4 }}>
                  <Button
                    label="J'ai reçu l'argent"
                    size="sm"
                    onPress={() => onConfirm(s.id, s.montant)}
                    isLoading={confirmReceipt.isPending && confirmReceipt.variables === s.id}
                  />
                </View>
              ) : null}
            </Row>
          ))
        )}
      </QueryStatus>
    </Section>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    backgroundColor: COLORS.white,
  },
  selectedOption: { borderColor: COLORS.primary, backgroundColor: '#FFF7ED' },
  optionText: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.gray[800], textTransform: 'capitalize' },
  amountOption: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
});
