import React from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Page, Callout, Grid, Section, Tile } from '@/src/components/kit';
import { SkeletonLine } from '@/src/components/common/Loader';
import { COLORS } from '@/src/constants';
import {
  useCurrentFiscalYear,
  useMembers,
  useSettings,
  usePendingRepayments,
  usePendingDisbursementsSg,
  usePendingDisbursementsTr,
  useAllLoans,
  usePendingPayments,
} from '@/src/hooks/useData';
import { useAuthStore, usePositionTitle } from '@/src/store/authStore';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { ROLE_LABELS, ROLE_SUMMARIES, fullName, isLoanOverdue } from '@/src/utils/labels';
import { describeError } from '@/src/api/client';
import { ROUTES } from '@/src/navigation/routes';

export default function Dashboard() {
  const router = useRouter();
  const positionTitle = usePositionTitle();
  const holder = useAuthStore((s) => s.session?.member);
  const isSg = positionTitle === 'SECRETAIRE_GENERAL';
  const isTr = positionTitle === 'TRESORIER';

  const settings = useSettings();
  const fiscalYear = useCurrentFiscalYear();
  const members = useMembers();
  const loans = useAllLoans();
  const disbursementsSg = usePendingDisbursementsSg(isSg);
  const disbursementsTr = usePendingDisbursementsTr(isTr);
  const payments = usePendingPayments(isTr);
  const repayments = usePendingRepayments(isTr);

  const p = settings.data;
  const fundsTotal =
    Number(p?.caisseInscriptions ?? 0) + Number(p?.caisseSolidarites ?? 0) + Number(p?.caisseEpargnes ?? 0);
  const breakdown = [
    { name: 'Épargnes · emprunts et retraits', value: Number(p?.caisseEpargnes ?? 0), color: '#F97A00' },
    { name: 'Solidarités · aides', value: Number(p?.caisseSolidarites ?? 0), color: '#FDBA74' },
    { name: 'Inscriptions', value: Number(p?.caisseInscriptions ?? 0), color: '#FED7AA' },
  ];
  const memberList = members.data ?? [];
  const upToDate = memberList.filter((m) => m.inscriptionPayee && Number(m.detteSolidarite) <= 0).length;
  const activeLoans = (loans.data ?? []).filter((x) => x.statut !== 'rembourse');
  const outstanding = activeLoans.reduce((total, x) => total + Number(x.montantARembourser ?? 0), 0);
  const overdue = activeLoans.filter(isLoanOverdue).length;

  return (
    <Page
      title={positionTitle ? ROLE_LABELS[positionTitle] : 'Bureau'}
      subtitle={holder ? fullName(holder) : undefined}
      refresh={[
        settings.refetch,
        fiscalYear.refetch,
        members.refetch,
        loans.refetch,
        ...(isSg ? [disbursementsSg.refetch] : []),
        ...(isTr ? [disbursementsTr.refetch, payments.refetch, repayments.refetch] : []),
      ]}
    >
      {positionTitle ? <Callout text={ROLE_SUMMARIES[positionTitle]} /> : null}

      {fiscalYear.isSuccess && !fiscalYear.data ? (
        <Callout
          tone="warning"
          title="Aucun exercice ouvert"
          text="Les versements, aides, retraits et emprunts sont bloqués tant qu'aucun exercice n'est ouvert."
          action={isSg ? { label: 'Ouvrir un exercice', onPress: () => router.push(ROUTES.board.management) } : undefined}
        />
      ) : fiscalYear.data ? (
        <Callout tone="success" text={`Exercice en cours depuis le ${formatDate(fiscalYear.data.dateOuverture)}.`} />
      ) : null}

      {isSg || isTr ? (
        <Section title="À traiter">
          <Grid>
            {isSg ? (
              <Tile
                label="Demandes à examiner"
                value={String(disbursementsSg.data?.length ?? 0)}
                glyph="document-text-outline"
                color={(disbursementsSg.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                loading={disbursementsSg.isLoading}
                onPress={() => router.push(ROUTES.board.disbursements)}
              />
            ) : null}
            {isSg ? (
              <Tile
                label="Emprunts en retard"
                value={String(overdue)}
                glyph="alarm-outline"
                color={overdue > 0 ? COLORS.error : COLORS.primary}
                loading={loans.isLoading}
                onPress={() => router.push(ROUTES.board.loans)}
              />
            ) : null}
            {isTr ? (
              <Tile
                label="Versements à valider"
                value={String(payments.data?.length ?? 0)}
                glyph="arrow-down-circle-outline"
                color={(payments.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                loading={payments.isLoading}
                onPress={() => router.push(ROUTES.board.payments)}
              />
            ) : null}
            {isTr ? (
              <Tile
                label="Sorties à payer"
                value={String(disbursementsTr.data?.length ?? 0)}
                glyph="arrow-up-circle-outline"
                color={(disbursementsTr.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                loading={disbursementsTr.isLoading}
                onPress={() => router.push(ROUTES.board.disbursements)}
              />
            ) : null}
            {isTr ? (
              <Tile
                label="Remboursements à valider"
                value={String(repayments.data?.length ?? 0)}
                glyph="repeat-outline"
                color={(repayments.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                loading={repayments.isLoading}
                onPress={() => router.push(ROUTES.board.loans)}
              />
            ) : null}
          </Grid>
        </Section>
      ) : null}

      <Section title="Caisses">
        {settings.isError ? (
          <Callout
            tone="error"
            title="Caisses indisponibles"
            text={describeError(settings.error)}
            action={{ label: 'Réessayer', onPress: () => void settings.refetch() }}
          />
        ) : (
          <View style={styles.funds}>
            <Text style={styles.fundsLabel}>Total des trois caisses</Text>
            {settings.isLoading ? (
              <SkeletonLine width={220} height={36} style={{ backgroundColor: 'rgba(255,255,255,0.18)' }} />
            ) : (
              <Text style={styles.fundsTotal}>{formatCurrency(fundsTotal)}</Text>
            )}
            <View style={styles.breakdown} accessibilityLabel="Répartition entre les trois caisses">
              {breakdown.map((c) => (
                <View key={c.name} style={{ flex: Math.max(c.value, 0.0001), backgroundColor: c.color }} />
              ))}
            </View>
            {breakdown.map((c) => (
              <View key={c.name} style={styles.legend}>
                <View style={[styles.chip, { backgroundColor: c.color }]} />
                <Text style={styles.legendName}>{c.name}</Text>
                <Text style={styles.legendValue}>{formatCurrency(c.value)}</Text>
              </View>
            ))}
          </View>
        )}
      </Section>

      <Section title="Membres et emprunts">
        <Grid>
          <Tile
            label="Membres"
            value={String(memberList.length)}
            glyph="people-outline"
            hint={members.isLoading ? undefined : `${upToDate} en règle de cotisations`}
            loading={members.isLoading}
            onPress={() => router.push(ROUTES.board.members)}
          />
          <Tile
            label="Emprunts en cours"
            value={String(activeLoans.length)}
            glyph="cash-outline"
            hint={loans.isLoading ? undefined : `${formatCurrency(outstanding)} à rembourser`}
            loading={loans.isLoading}
            onPress={() => router.push(ROUTES.board.loans)}
          />
          {!isSg ? (
            <Tile
              label="Emprunts en retard"
              value={String(overdue)}
              glyph="alarm-outline"
              color={overdue > 0 ? COLORS.error : COLORS.primary}
              loading={loans.isLoading}
              onPress={() => router.push(ROUTES.board.loans)}
            />
          ) : null}
        </Grid>
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  funds: { backgroundColor: COLORS.ink, borderRadius: 26, padding: 20, gap: 12 },
  fundsLabel: { color: '#D9C2B0', fontSize: 13, fontWeight: '600' },
  fundsTotal: { color: COLORS.white, fontSize: 36, fontWeight: '800', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  breakdown: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chip: { width: 10, height: 10, borderRadius: 3 },
  legendName: { flex: 1, color: '#E7DDD5', fontSize: 14 },
  legendValue: { color: COLORS.white, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
