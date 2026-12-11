import React, { useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Badge, Card } from '@/src/components/ui';
import { Page, QueryStatus, Grid, Row, InfoRow, Section, Segments, Tile, Empty } from '@/src/components/kit';
import { COLORS, CONTACT_LINKS } from '@/src/constants';
import { useMember, useMemberLoans, useMemberDisbursements, useMemberPayments } from '@/src/hooks/useData';
import { formatCurrency, formatDate } from '@/src/utils/format';
import {
  PAYMENT_REASON_LABELS,
  disbursementLabel,
  fullName,
  loanChip,
  disbursementChip,
  paymentChip,
  memberStatus,
} from '@/src/utils/labels';

type ViewName = 'payments' | 'disbursements' | 'loans';

/** Fiche d'un membre, consultable par tous les postes du bureau. */
export default function MemberProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const member = useMember(id);
  const payments = useMemberPayments(id);
  const disbursements = useMemberDisbursements(id);
  const loans = useMemberLoans(id);
  const [view, setView] = useState<ViewName>('payments');

  const m = member.data;
  const situation = m ? memberStatus(m) : null;

  return (
    <Page
      title={m ? fullName(m) : 'Fiche membre'}
      subtitle={m?.couriel}
      goBack
      refresh={[member.refetch, payments.refetch, disbursements.refetch, loans.refetch]}
    >
      <QueryStatus request={member}>
        {m && situation ? (
          <>
            <View style={{ flexDirection: 'row' }}>
              <Badge label={situation.label} color={situation.color} bgColor={situation.background} />
            </View>
            <Card style={{ gap: 0 }}>
              <InfoRow label="Téléphone" value={m.telephone} />
              <InfoRow label="Compte activé" value={m.compteVerifie ? 'Oui' : 'Non (mot de passe provisoire)'} />
              <InfoRow label="Inscription" value={m.inscriptionPayee ? 'Payée' : `Due : ${formatCurrency(m.detteInscription)}`} />
              <InfoRow label="Solidarité" value={Number(m.detteSolidarite) > 0 ? `Due : ${formatCurrency(m.detteSolidarite)}` : 'À jour'} />
              {m.dateCreation ? <InfoRow label="Enregistré le" value={formatDate(m.dateCreation)} /> : null}
              {m.dateDerniereConnexion ? (
                <InfoRow label="Dernière connexion" value={formatDate(m.dateDerniereConnexion)} />
              ) : null}
            </Card>
            <View style={styles.contacts}>
              {contactsFor(m.telephone, m.couriel).map((c) => (
                <TouchableOpacity
                  key={c.label}
                  style={styles.contact}
                  onPress={() => void Linking.openURL(c.link)}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.label} ${fullName(m)}`}
                >
                  <Feather name={c.glyph} size={20} color={COLORS.primary} />
                  <Text style={styles.contactText}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Grid>
              <Tile label="Épargne" value={formatCurrency(m.epargne)} glyph="wallet-outline" />
              <Tile label="Intérêts" value={formatCurrency(m.interet)} glyph="trending-up-outline" color={COLORS.success} />
              <Tile
                label="Reste à rembourser"
                value={formatCurrency(m.dette)}
                glyph="cash-outline"
                color={Number(m.dette) > 0 ? COLORS.warning : COLORS.primary}
              />
            </Grid>
          </>
        ) : null}
      </QueryStatus>

      <Segments<ViewName>
        options={[
          { itemKey: 'payments', label: 'Versements' },
          { itemKey: 'disbursements', label: 'Sorties' },
          { itemKey: 'loans', label: 'Emprunts' },
        ]}
        value={view}
        onChange={setView}
      />

      {view === 'payments' ? (
        <Section title="Versements">
          <QueryStatus request={payments}>
            {(payments.data ?? []).length === 0 ? (
              <Empty text="Aucun versement." />
            ) : (
              (payments.data ?? []).map((v) => (
                <Row
                  key={v.id}
                  title={PAYMENT_REASON_LABELS[v.raison] ?? v.raison}
                  subtitle={formatDate(v.dateVersement)}
                  montant={v.montant}
                  chip={paymentChip(v.statut)}
                />
              ))
            )}
          </QueryStatus>
        </Section>
      ) : null}

      {view === 'disbursements' ? (
        <Section title="Aides, retraits et emprunts demandés">
          <QueryStatus request={disbursements}>
            {(disbursements.data ?? []).length === 0 ? (
              <Empty text="Aucune demande." />
            ) : (
              (disbursements.data ?? []).map((s) => (
                <Row
                  key={s.id}
                  title={disbursementLabel(s.raison)}
                  subtitle={formatDate(s.dateSortie)}
                  montant={s.montant}
                  chip={disbursementChip(s.statut, s.raison)}
                />
              ))
            )}
          </QueryStatus>
        </Section>
      ) : null}

      {view === 'loans' ? (
        <Section title="Emprunts">
          <QueryStatus request={loans}>
            {(loans.data ?? []).length === 0 ? (
              <Empty text="Aucun emprunt." />
            ) : (
              (loans.data ?? []).map((p) => (
                <Row
                  key={p.id}
                  title={`Emprunt de ${formatCurrency(p.montant)}`}
                  subtitle={`Échéance ${formatDate(p.dateEcheance)} · reste ${formatCurrency(p.montantARembourser)}`}
                  chip={loanChip(p)}
                />
              ))
            )}
          </QueryStatus>
        </Section>
      ) : null}
    </Page>
  );
}

/** Numéro camerounais au format international (237 suivi des 9 chiffres). */
function international(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('237') ? digits : `237${digits}`;
}

function contactsFor(phone: string, email: string) {
  const phoneNumber = international(phone);
  return [
    { label: 'Appeler', glyph: 'phone' as const, link: `${CONTACT_LINKS.call}${phoneNumber}` },
    { label: 'WhatsApp', glyph: 'message-circle' as const, link: `${CONTACT_LINKS.whatsapp}${phoneNumber}` },
    { label: 'E-mail', glyph: 'mail' as const, link: `${CONTACT_LINKS.email}${email}` },
  ];
}

const styles = StyleSheet.create({
  contacts: { flexDirection: 'row', gap: 10 },
  contact: {
    flex: 1,
    height: 60,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  contactText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
});
