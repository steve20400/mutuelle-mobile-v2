import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/src/components/ui';
import { Page, Callout, Grid, Row, Section, Tile, Empty } from '@/src/components/kit';
import { SkeletonGroup, SkeletonLine } from '@/src/components/common/Loader';
import { COLORS } from '@/src/constants';
import {
  useCurrentFiscalYear,
  useCurrentMember,
  useSettings,
  useMemberLoans,
  useBalance,
  useMemberDisbursements,
  useMemberPayments,
} from '@/src/hooks/useData';
import { useAuthStore } from '@/src/store/authStore';
import {
  PAYMENT_REASON_LABELS,
  isLoan,
  disbursementLabel,
  fullName,
  disbursementChip,
  paymentChip,
  isLoanOverdue,
  type Chip,
} from '@/src/utils/labels';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { computeSolidarityPaid } from '@/src/utils/solidarity';
import { describeError } from '@/src/api/client';
import { ROUTES } from '@/src/navigation/routes';

interface Operation {
  id: string;
  date: string;
  title: string;
  montant: number;
  direction: 'in' | 'out';
  chip: Chip;
}

export default function MemberHome() {
  const router = useRouter();
  const id = useAuthStore((s) => s.session?.member.id);
  const member = useCurrentMember();
  const balance = useBalance(id);
  const payments = useMemberPayments(id);
  const disbursements = useMemberDisbursements(id);
  const loans = useMemberLoans(id);
  const fiscalYear = useCurrentFiscalYear();
  const settings = useSettings();

  const profile = member.data;
  // Solidarité réellement versée plutôt que la dette restante (EYENGA ZAMBO)
  const solidarityDebt = Number(profile?.detteSolidarite ?? 0);
  const solidarityPaid = computeSolidarityPaid({
    payments: payments.data,
    profile,
    settings: settings.data,
  });
  // L'écran s'affiche tout de suite ; seules les zones de données attendent (TADONKENG Coretta)
  const loadingProfile = member.isLoading;
  const loadingBalance = member.isLoading && balance.isLoading;
  const loadingOperations = payments.isLoading || disbursements.isLoading;
  const loadingSolidarity = loadingProfile || payments.isLoading || settings.isLoading;

  const toConfirm = (disbursements.data ?? []).filter(
    (s) => s.statut === 'accepte_par_sg_accepte_par_tr' && !isLoan(s.raison)
  );
  const overdue = (loans.data ?? []).filter(isLoanOverdue);

  const operations: Operation[] = [
    ...(payments.data ?? []).map((v) => ({
      id: `v-${v.id}`,
      date: v.dateVersement,
      title: `Versement : ${PAYMENT_REASON_LABELS[v.raison] ?? v.raison}`,
      montant: v.montant,
      direction: 'in' as const,
      chip: paymentChip(v.statut),
    })),
    ...(disbursements.data ?? []).map((s) => ({
      id: `s-${s.id}`,
      date: s.dateSortie,
      title: disbursementLabel(s.raison),
      montant: s.montant,
      direction: 'out' as const,
      chip: disbursementChip(s.statut, s.raison),
    })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);

  return (
    <Page
      title={profile ? `Bonjour, ${fullName(profile).split(' ')[0]}` : 'Accueil'}
      subtitle={fiscalYear.data ? `Exercice ouvert depuis le ${formatDate(fiscalYear.data.dateOuverture)}` : undefined}
      refresh={[member.refetch, balance.refetch, payments.refetch, disbursements.refetch, loans.refetch, fiscalYear.refetch, settings.refetch]}
    >
      {member.isError ? (
        <Callout
          tone="error"
          title="Chargement impossible"
          text={describeError(member.error)}
          action={{ label: 'Réessayer', onPress: () => void member.refetch() }}
        />
      ) : null}

      <Card style={styles.balance}>
        <Image source={require('@/assets/images/logo-blanc.png')} style={styles.watermark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
        <Text style={styles.balanceLabel}>Mon solde</Text>
        {loadingBalance ? (
          <SkeletonLine width={190} height={34} style={{ backgroundColor: 'rgba(255,255,255,0.25)', marginVertical: 2 }} />
        ) : (
          <Text style={styles.balanceValue}>{formatCurrency(balance.data?.soldeTotal ?? profile?.epargne)}</Text>
        )}
        <Text style={styles.balanceHint}>
          Les intérêts viennent des emprunts des autres membres, partagés selon votre épargne.
        </Text>
        {/* Un seul raccourci : les autres actions sont déjà dans la barre d'onglets (KENNE DIHA) */}
        <TouchableOpacity
          style={styles.deposit}
          onPress={() => router.push({ pathname: ROUTES.member.payments, params: { view: 'savings' } })}
          accessibilityRole="button"
          accessibilityLabel="Épargner"
        >
          <Ionicons name="add-circle-outline" size={22} color={COLORS.primary} />
          <Text style={styles.depositText}>Épargner</Text>
        </TouchableOpacity>
      </Card>

      {fiscalYear.isSuccess && !fiscalYear.data ? (
        <Callout
          tone="warning"
          text="Aucun exercice n'est ouvert : les versements et les demandes sont suspendus jusqu'à l'ouverture par le secrétaire général."
        />
      ) : null}

      {overdue.map((p) => (
        <Callout
          key={p.id}
          tone="error"
          title="Emprunt arrivé à échéance"
          text={`Votre emprunt de ${formatCurrency(p.montant)} devait être remboursé le ${formatDate(p.dateEcheance)}. Reste : ${formatCurrency(p.montantARembourser)}. Une pénalité peut être appliquée.`}
          action={{ label: 'Rembourser', onPress: () => router.push(ROUTES.member.loans) }}
        />
      ))}

      {toConfirm.map((s) => (
        <Callout
          key={s.id}
          tone="success"
          title={`${disbursementLabel(s.raison)} accordé`}
          text={`${formatCurrency(s.montant)} vous ont été accordés. Confirmez la réception une fois l'argent reçu.`}
          action={{
            label: 'Confirmer la réception',
            onPress: () => router.push({ pathname: ROUTES.member.requests, params: { view: 'tracking' } }),
          }}
        />
      ))}

      {profile && profile.detteSolidarite > 0 ? (
        <Callout
          tone="warning"
          title="Cotisation de solidarité"
          text={`Il vous reste ${formatCurrency(profile.detteSolidarite)} à verser pour cet exercice. Sans elle, les aides et les emprunts restent fermés.`}
          action={{
            label: 'Verser maintenant',
            onPress: () => router.push({ pathname: ROUTES.member.payments, params: { view: 'solidarity' } }),
          }}
        />
      ) : null}

      <Grid>
        <Tile label="Épargne" value={formatCurrency(profile?.epargne)} glyph="wallet-outline" loading={loadingProfile} />
        <Tile
          label="Intérêts reçus"
          value={formatCurrency(profile?.interet)}
          glyph="trending-up-outline"
          color={COLORS.success}
          loading={loadingProfile}
        />
        <Tile
          label="Reste à rembourser"
          value={formatCurrency(profile?.dette)}
          glyph="cash-outline"
          color={profile && profile.dette > 0 ? COLORS.warning : COLORS.primary}
          loading={loadingProfile}
        />
        <Tile
          label="Solidarité versée"
          value={formatCurrency(solidarityPaid)}
          glyph="people-outline"
          color={solidarityDebt > 0 ? COLORS.warning : COLORS.success}
          hint={solidarityDebt > 0 ? `Reste dû : ${formatCurrency(solidarityDebt)}` : 'À jour'}
          loading={loadingSolidarity}
          onPress={() =>
            router.push({ pathname: ROUTES.member.payments, params: { view: 'solidarity' } })
          }
        />
      </Grid>

      <Section title="Dernières opérations">
        {loadingOperations ? (
          <SkeletonGroup type="rows" count={3} />
        ) : operations.length === 0 ? (
          <Empty text="Aucune opération pour le moment." />
        ) : (
          operations.map((o) => (
            <Row
              key={o.id}
              title={o.title}
              subtitle={`${o.direction === 'in' ? 'Entrée' : 'Sortie'} · ${formatDate(o.date)}`}
              montant={o.montant}
              chip={o.chip}
            />
          ))
        )}
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  balance: { backgroundColor: COLORS.primary, gap: 8, padding: 20, borderRadius: 26, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -70, top: -64, width: 230, height: 230, opacity: 0.08 },
  balanceLabel: { color: '#FFF1E3', fontSize: 13, fontWeight: '600' },
  balanceValue: { color: COLORS.white, fontSize: 40, fontWeight: '800', letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
  balanceHint: { color: '#FFE4CC', fontSize: 13, lineHeight: 18 },
  deposit: {
    marginTop: 8,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
  },
  depositText: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
});
