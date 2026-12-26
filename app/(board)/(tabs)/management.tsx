import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input } from '@/src/components/ui';
import { AmountField, Page, Callout, QueryStatus, InfoRow, Section, Segments, Empty } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { isApiError } from '@/src/api/client';
import { ERROR_CODE } from '@/src/api/errorCodes';
import type { FiscalYearOpening, AidSetting, GeneralSettings } from '@/src/api/types';
import { COLORS } from '@/src/constants';
import { useAction, useAids, useCurrentFiscalYear, useFiscalYears, useSettings } from '@/src/hooks/useData';
import { usePositionTitle } from '@/src/store/authStore';
import { useToast } from '@/src/store/toastStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { parseAmount } from '@/src/utils/labels';
import { ROUTES } from '@/src/navigation/routes';

type ViewName = 'fiscal-year' | 'settings' | 'aids';

/** Réservé au secrétaire général : exercices, règles de la mutuelle et types d'aide. */
export default function Management() {
  const positionTitle = usePositionTitle();
  const [view, setView] = useState<ViewName>('fiscal-year');
  if (positionTitle !== 'SECRETAIRE_GENERAL') return <Redirect href={ROUTES.board.dashboard} />;

  return (
    <Page title="Gestion" subtitle="Exercices, règles et aides">
      <Segments<ViewName>
        options={[
          { itemKey: 'fiscal-year', label: 'Exercice' },
          { itemKey: 'settings', label: 'Règles' },
          { itemKey: 'aids', label: 'Aides' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'fiscal-year' ? <FiscalYear /> : null}
      {view === 'settings' ? <SettingsPanel /> : null}
      {view === 'aids' ? <AidsTab /> : null}
    </Page>
  );
}

// ─── Exercice ────────────────────────────────────────────────────────────────
function FiscalYear() {
  const inProgress = useCurrentFiscalYear();
  const history = useFiscalYears();
  const [result, setResult] = useState<FiscalYearOpening | null>(null);
  const open = useAction((force: boolean) => api.fiscalYears.open(force), 'Exercice ouvert.');
  const close = useAction(() => api.fiscalYears.close(), 'Exercice clôturé.');

  const onOpen = async () => {
    const ok = await askConfirmation({
      title: 'Ouvrir un nouvel exercice',
      message:
        "Le renflouement est réparti entre les membres actifs : chacun reçoit une part d'inscription et une part de solidarité à payer.",
      confirmLabel: 'Ouvrir',
    });
    if (!ok) return;
    open.mutate(false, {
      onSuccess: setResult,
      onError: async (error) => {
        if (!isApiError(error) || error.code !== ERROR_CODE.fiscalYearHasActiveLoans) return;
        const force = await askConfirmation({
          title: 'Emprunts non remboursés',
          message: `${error.message}\n\nOuvrir quand même ? Les emprunts en cours seront reportés sur le nouvel exercice.`,
          confirmLabel: 'Ouvrir quand même',
          destructive: true,
        });
        if (force) open.mutate(true, { onSuccess: setResult });
      },
    });
  };

  const onClose = async () => {
    const ok = await askConfirmation({
      title: "Clôturer l'exercice",
      message: 'Plus aucun versement ni demande ne sera possible avant l’ouverture du prochain exercice.',
      confirmLabel: 'Clôturer',
      destructive: true,
    });
    if (ok) close.mutate(undefined, { onSuccess: () => setResult(null) });
  };

  return (
    <>
      <Section title="Exercice en cours">
        <QueryStatus count={1} request={inProgress}>
          {inProgress.data ? (
            <Card style={{ gap: 0 }}>
              <InfoRow label="Ouvert le" value={formatDate(inProgress.data.dateOuverture)} />
              <InfoRow
                label="Part d'inscription par membre"
                value={inProgress.data.partInscription != null ? formatCurrency(inProgress.data.partInscription) : '-'}
              />
              <InfoRow
                label="Part de solidarité par membre"
                value={inProgress.data.partSolidarite != null ? formatCurrency(inProgress.data.partSolidarite) : '-'}
              />
            </Card>
          ) : (
            <Callout tone="warning" text="Aucun exercice n'est ouvert. Les opérations des membres sont bloquées." />
          )}
        </QueryStatus>
        {result ? (
          <Callout
            tone="success"
            title="Renflouement réparti"
            text={`${result.nbMembresActifs} membres actifs · inscription ${formatCurrency(result.partInscription)} chacun · solidarité ${formatCurrency(result.partSolidarite)} chacun.`}
          />
        ) : null}
        {inProgress.data ? (
          <Button label="Clôturer l'exercice" variant="danger" onPress={onClose} isLoading={close.isPending} />
        ) : inProgress.isSuccess ? (
          <Button label="Ouvrir un exercice" onPress={onOpen} isLoading={open.isPending} />
        ) : null}
      </Section>

      <Section title="Exercices précédents">
        <QueryStatus count={2} request={history}>
          {(history.data ?? []).length === 0 ? (
            <Empty text="Aucun exercice." />
          ) : (
            [...(history.data ?? [])]
              .sort((a, b) => (a.dateOuverture < b.dateOuverture ? 1 : -1))
              .map((e) => (
                <Card key={e.id} style={{ gap: 0 }}>
                  <InfoRow label="Ouvert le" value={formatDate(e.dateOuverture)} />
                  <InfoRow label="Fermé le" value={e.dateFermeture ? formatDate(e.dateFermeture) : 'En cours'} />
                </Card>
              ))
          )}
        </QueryStatus>
      </Section>
    </>
  );
}

// ─── Règles de la mutuelle ───────────────────────────────────────────────────
type NumericKey = Exclude<keyof GeneralSettings, 'id'>;

const FIELDS: { itemKey: NumericKey; label: string; hint?: string; percentage?: boolean }[] = [
  { itemKey: 'montantInscription', label: "Droit d'inscription (FCFA)" },
  { itemKey: 'montantSolidarite', label: 'Cotisation de solidarité de référence (FCFA)' },
  { itemKey: 'tauxInteretEmprunts', label: 'Taux d’intérêt des emprunts (%)', percentage: true, hint: 'Retenu à l’octroi et partagé entre épargnants.' },
  { itemKey: 'facteurEmprunt', label: "Facteur d'emprunt", hint: 'Plafond d’un emprunt = épargne × facteur.' },
  { itemKey: 'dureeMaximaleEmprunt', label: "Durée d'un emprunt (mois)" },
  { itemKey: 'montantPenaliteRetard', label: 'Pénalité de retard (FCFA)' },
  { itemKey: 'mensualiteRenflouement', label: 'Mensualité de renflouement (FCFA)' },
  { itemKey: 'nbMoisRenflouement', label: 'Nombre de mois de renflouement' },
  { itemKey: 'complementRenflouement', label: 'Complément de renflouement (FCFA)' },
  { itemKey: 'forfaitRenflouement', label: 'Forfait de renflouement (FCFA)' },
];

function SettingsPanel() {
  const settings = useSettings();
  const [entries, setEntries] = useState<Partial<Record<NumericKey, string>>>({});
  const [errorText, setErrorText] = useState<string>();
  const save = useAction((p: GeneralSettings) => api.settings.edit(p), 'Règles enregistrées.');

  useEffect(() => {
    const p = settings.data;
    if (!p) return;
    const initialEntries: Partial<Record<NumericKey, string>> = {};
    for (const c of FIELDS) {
      const value = Number(p[c.itemKey] ?? 0);
      initialEntries[c.itemKey] = c.percentage ? String(Math.round(value * 10000) / 100) : String(value);
    }
    setEntries(initialEntries);
  }, [settings.data]);

  const onSave = async () => {
    if (!settings.data) return;
    const modified: GeneralSettings = { ...settings.data };
    for (const c of FIELDS) {
      const value = Number((entries[c.itemKey] ?? '').replace(',', '.').replace(/\s/g, ''));
      if (!Number.isFinite(value) || value < 0) {
        setErrorText(`Valeur invalide pour « ${c.label} ».`);
        return;
      }
      (modified as unknown as Record<string, number>)[c.itemKey] = c.percentage ? value / 100 : value;
    }
    setErrorText(undefined);
    const ok = await askConfirmation({
      title: 'Enregistrer les règles',
      message: 'Les nouvelles règles s’appliquent aux prochaines opérations de tous les membres.',
      confirmLabel: 'Enregistrer',
    });
    if (ok) save.mutate(modified);
  };

  const p = settings.data;
  return (
    <QueryStatus count={4} request={settings}>
      <Section title="Caisses (lecture seule)">
        <Card style={{ gap: 0 }}>
          <InfoRow label="Inscriptions" value={formatCurrency(p?.caisseInscriptions)} />
          <InfoRow label="Solidarités" value={formatCurrency(p?.caisseSolidarites)} />
          <InfoRow label="Épargnes" value={formatCurrency(p?.caisseEpargnes)} />
        </Card>
      </Section>
      <Section title="Règles">
        {FIELDS.map((c) => (
          <Input
            key={c.itemKey}
            label={c.label}
            hint={c.hint}
            keyboardType="decimal-pad"
            value={entries[c.itemKey] ?? ''}
            onChangeText={(t) => setEntries((s) => ({ ...s, [c.itemKey]: t }))}
          />
        ))}
        {errorText ? <Callout tone="error" text={errorText} /> : null}
        <Button label="Enregistrer les règles" onPress={onSave} isLoading={save.isPending} />
      </Section>
    </QueryStatus>
  );
}

// ─── Types d'aide ────────────────────────────────────────────────────────────
function AidsTab() {
  const aids = useAids();
  const toast = useToast();
  const [type, setType] = useState('');
  const [amount, setAmount] = useState('');
  const create = useAction(
    ({ t, m }: { t: string; m: number }) => api.aids.create(t, m),
    "Type d'aide ajouté."
  );
  const remove = useAction((a: AidSetting) => api.aids.remove(a.id), "Type d'aide supprimé.");

  const add = () => {
    const m = parseAmount(amount);
    if (!type.trim()) return toast.error("Donnez un nom à l'aide (ex. décès, naissance, mariage).");
    if (!Number.isFinite(m) || m <= 0) return toast.error('Saisissez un montant supérieur à 0.');
    create.mutate(
      { t: type.trim().toLowerCase(), m },
      {
        onSuccess: () => {
          setType('');
          setAmount('');
        },
      }
    );
  };

  const onRemove = async (a: AidSetting) => {
    const ok = await askConfirmation({
      title: "Supprimer ce type d'aide",
      message: `« ${a.typeAide} » ne pourra plus être demandée par les membres.`,
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (ok) remove.mutate(a);
  };

  return (
    <>
      <Section title="Aides proposées aux membres">
        <QueryStatus count={3} request={aids}>
          {(aids.data ?? []).length === 0 ? (
            <Empty text="Aucun type d'aide défini." />
          ) : (
            (aids.data ?? []).map((a) => (
              <View key={a.id} style={styles.hint}>
                <Text style={styles.aidName}>{a.typeAide}</Text>
                <Text style={styles.aidAmount}>{formatCurrency(a.montant)}</Text>
                <TouchableOpacity
                  onPress={() => onRemove(a)}
                  accessibilityRole="button"
                  accessibilityLabel={`Supprimer l'aide ${a.typeAide}`}
                >
                  <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </QueryStatus>
      </Section>
      <Section title="Ajouter un type d'aide">
        <Input label="Événement" placeholder="décès, naissance, mariage…" value={type} onChangeText={setType} />
        <AmountField label="Montant versé au membre" value={amount} onChange={setAmount} />
        <Button label="Ajouter" onPress={add} isLoading={create.isPending} />
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  aidName: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.gray[800], textTransform: 'capitalize' },
  aidAmount: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
});
