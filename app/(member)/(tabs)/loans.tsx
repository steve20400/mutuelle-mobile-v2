import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button, Card, Badge } from '@/src/components/ui';
import {
  AmountField,
  Page,
  Callout,
  QueryStatus,
  Row,
  InfoRow,
  Section,
  Empty,
} from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { Loan } from '@/src/api/types';
import { COLORS } from '@/src/constants';
import {
  useAction,
  useLoanEligibility,
  useCurrentMember,
  useSettings,
  useMemberLoans,
  useLoanRepayments,
  useMemberDisbursements,
} from '@/src/hooks/useData';
import { useAuthStore } from '@/src/store/authStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { isLoan, parseAmount, loanChip, repaymentChip, disbursementChip } from '@/src/utils/labels';

export default function MyLoans() {
  const id = useAuthStore((s) => s.session?.member.id);
  const member = useCurrentMember();
  const eligibility = useLoanEligibility(id);
  const settings = useSettings();
  const loans = useMemberLoans(id);
  const disbursements = useMemberDisbursements(id);
  const [entry, setEntry] = useState('');
  const [errorText, setErrorText] = useState<string>();

  const submit = useAction(
    (amount: number) => api.disbursements.requestLoan(id!, amount),
    'Demande envoyée au secrétaire général.'
  );

  const rate = Number(settings.data?.tauxInteretEmprunts ?? 0);
  const maxMonths = settings.data?.dureeMaximaleEmprunt ?? 3;
  const limit = Number(
    eligibility.data?.montantMaximum ??
      Number(member.data?.epargne ?? 0) * Number(settings.data?.facteurEmprunt ?? 0)
  );
  const amount = parseAmount(entry);
  const interestTotal = Number.isFinite(amount) ? Math.floor(amount * rate) : 0;
  const pendingRequests = (disbursements.data ?? []).filter(
    (s) => isLoan(s.raison) && (s.statut === 'en_attente_secretaire_general' || s.statut === 'en_attente_tresorier')
  );
  const loanList = [...(loans.data ?? [])].sort((a, b) => (a.datePret < b.datePret ? 1 : -1));

  const send = async () => {
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorText('Saisissez un montant supérieur à 0.');
      return;
    }
    if (limit > 0 && amount > limit) {
      setErrorText(`Votre plafond est de ${formatCurrency(limit)} (épargne × ${settings.data?.facteurEmprunt ?? '?'}).`);
      return;
    }
    setErrorText(undefined);
    const ok = await askConfirmation({
      title: 'Demander un emprunt',
      message:
        `Montant demandé : ${formatCurrency(amount)}\n` +
        `Intérêts retenus à l'octroi : ${formatCurrency(interestTotal)}\n` +
        `Vous recevrez : ${formatCurrency(amount - interestTotal)}\n` +
        `À rembourser sous ${maxMonths} mois : ${formatCurrency(amount)}`,
      askConfirmation: 'Envoyer la demande',
    });
    if (ok) submit.mutate(amount, { onSuccess: () => setEntry('') });
  };

  return (
    <Page
      title="Mes emprunts"
      subtitle="Demander, suivre et rembourser"
      refresh={[member.refetch, eligibility.refetch, settings.refetch, loans.refetch, disbursements.refetch]}
    >
      <Section title="Nouvelle demande">
      <QueryStatus count={1} request={eligibility}>
          {eligibility.data && !eligibility.data.eligible ? (
            <Callout tone="warning" title="Emprunt indisponible pour le moment" text={eligibility.data.message} />
          ) : (
            <>
              <Callout
                tone="info"
                text={`Vous pouvez emprunter jusqu'à ${formatCurrency(limit)}. Les intérêts (${(rate * 100).toLocaleString('fr-FR')} %) sont retenus à l'octroi et partagés entre les épargnants ; vous remboursez le montant emprunté sous ${maxMonths} mois.`}
              />
              <AmountField label="Montant souhaité" value={entry} onChange={setEntry} error={errorText} />
              {Number.isFinite(amount) && amount > 0 ? (
                <Card style={{ gap: 0 }}>
                  <InfoRow label="Intérêts retenus" value={formatCurrency(interestTotal)} />
                  <InfoRow label="Vous recevrez" value={formatCurrency(amount - interestTotal)} />
                  <InfoRow label="À rembourser" value={formatCurrency(amount)} />
                </Card>
              ) : null}
              <Button label="Envoyer la demande" onPress={send} isLoading={submit.isPending} />
            </>
          )}
        </QueryStatus>
      </Section>

      {pendingRequests.length > 0 ? (
        <Section title="Demandes en cours d'examen">
          {pendingRequests.map((s) => (
            <Row
              key={s.id}
              title="Demande d'emprunt"
              subtitle={formatDate(s.dateSortie)}
              montant={s.montant}
              chip={disbursementChip(s.statut, s.raison)}
            />
          ))}
        </Section>
      ) : null}

      <Section title="Mes emprunts">
       <QueryStatus count={2} request={loans}>
          {loanList.length === 0 ? (
            <Empty text="Vous n'avez aucun emprunt." />
          ) : (
            loanList.map((p) => <LoanCard key={p.id} loan={p} />)
          )}
        </QueryStatus>
      </Section>
    </Page>
  );
}

function LoanCard({ loan }: { loan: Loan }) {
  const [isOpen, setIsOpen] = useState(false);
  const [entry, setEntry] = useState('');
  const [errorText, setErrorText] = useState<string>();
  const repayments = useLoanRepayments(isOpen ? loan.id : null);
  const repay = useAction(
    (amount: number) => api.repayments.submit(loan.id, amount),
    'Remboursement déclaré. Le trésorier va le valider.'
  );
  const chip = loanChip(loan);
  const remaining = Number(loan.montantARembourser ?? 0);
  const pending = (repayments.data ?? []).some((r) => r.statut === 'en_attente_tr');

  const declare = async () => {
    const amount = parseAmount(entry);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorText('Saisissez un montant supérieur à 0.');
      return;
    }
    if (amount > remaining) {
      setErrorText(`Le montant dépasse le reste à rembourser (${formatCurrency(remaining)}).`);
      return;
    }
    setErrorText(undefined);
    const ok = await askConfirmation({
      title: 'Déclarer un remboursement',
      message: `Vous déclarez avoir remis ${formatCurrency(amount)} au trésorier pour cet emprunt.`,
    });
    if (ok) repay.mutate(amount, { onSuccess: () => setEntry('') });
  };

  return (
    <Card style={styles.panel}>
      <TouchableOpacity onPress={() => setIsOpen((o) => !o)} style={styles.panelTop} accessibilityRole="button">
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.panelTitle}>Emprunt de {formatCurrency(loan.montant)}</Text>
          <Text style={styles.panelSubtitle}>
            Accordé le {formatDate(loan.datePret)} · échéance le {formatDate(loan.dateEcheance)}
          </Text>
        </View>
        <Badge label={chip.label} color={chip.color} bgColor={chip.background} size="sm" />
      </TouchableOpacity>
      <InfoRow label="Reste à rembourser" value={formatCurrency(remaining)} />

      {isOpen ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.subtitle}>Remboursements</Text>
          <QueryStatus count={2} request={repayments}>  
            {(repayments.data ?? []).length === 0 ? (
              <Text style={styles.panelSubtitle}>Aucun remboursement déclaré.</Text>
            ) : (
              (repayments.data ?? []).map((r) => {
                const p = repaymentChip(r.statut);
                return (
                  <View key={r.id} style={styles.remboursement}>
                    <Text style={styles.panelSubtitle}>{formatDate(r.dateRemboursement)}</Text>
                    <Text style={styles.montant}>{formatCurrency(r.montant)}</Text>
                    <Badge label={p.label} color={p.color} bgColor={p.background} size="sm" />
                  </View>
                );
              })
            )}
          </QueryStatus>
          {loan.statut !== 'rembourse' && remaining > 0 ? (
            pending ? (
              <Callout tone="warning" text="Un remboursement attend la validation du trésorier." />
            ) : (
              <>
                <AmountField label="Montant remboursé" value={entry} onChange={setEntry} error={errorText} />
                <Button label="Déclarer le remboursement" onPress={declare} isLoading={repay.isPending} />
              </>
            )
          ) : null}
        </View>
      ) : (
        <TouchableOpacity onPress={() => setIsOpen(true)}>
          <Text style={styles.link}>
            {loan.statut === 'rembourse' ? 'Voir les remboursements' : 'Rembourser ou voir le détail'}
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8, padding: 14 },
  panelTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  panelTitle: { fontSize: 15, fontWeight: '800', color: COLORS.gray[900] },
  panelSubtitle: { fontSize: 12, color: COLORS.gray[500] },
  subtitle: { fontSize: 13, fontWeight: '700', color: COLORS.gray[700], marginTop: 4 },
  remboursement: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  montant: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  link: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
});
