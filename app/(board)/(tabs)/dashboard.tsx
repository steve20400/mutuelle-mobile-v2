import React from 'react';
import { useRouter } from 'expo-router';
import { Page, Callout, Grid, Section, Tile } from '@/src/components/kit';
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
          <Grid>
            <Tile
              label="Total des caisses"
              value={formatCurrency(fundsTotal)}
              glyph="business-outline"
              loading={settings.isLoading}
            />
            <Tile
              label="Épargnes"
              value={formatCurrency(p?.caisseEpargnes)}
              glyph="wallet-outline"
              hint="Prête aux emprunts et aux retraits"
              loading={settings.isLoading}
            />
            <Tile
              label="Solidarités"
              value={formatCurrency(p?.caisseSolidarites)}
              glyph="heart-outline"
              hint="Finance les aides"
              loading={settings.isLoading}
            />
            <Tile
              label="Inscriptions"
              value={formatCurrency(p?.caisseInscriptions)}
              glyph="person-add-outline"
              loading={settings.isLoading}
            />
          </Grid>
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