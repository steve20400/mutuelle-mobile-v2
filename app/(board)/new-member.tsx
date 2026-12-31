import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Button, Card, Input } from '@/src/components/ui';
import { Page, Callout, InfoRow, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { describeError, isApiError } from '@/src/api/client';
import { ERROR_CODE } from '@/src/api/errorCodes';
import type { Member, NewMember } from '@/src/api/types';
import { COLORS } from '@/src/constants';
import { useAction } from '@/src/hooks/useData';
import { usePositionTitle } from '@/src/store/authStore';
import { fullName } from '@/src/utils/labels';
import { ROUTES, memberProfile } from '@/src/navigation/routes';

const EMPTY: NewMember = { nom: '', prenom: '', couriel: '', telephone: '', inscriptionPayee: false };
const PHONE_PATTERN = /^(?:\+?237)?[26]\d{8}$/;
/** Champs du formulaire qu'un refus du serveur peut désigner. */
const TEXT_FIELDS = ['nom', 'prenom', 'couriel', 'telephone'] as const;

/**
 * Traduit un refus du serveur en messages placés sous les champs concernés (tâche T0) :
 * VALIDATION_FAILED porte le détail champ par champ, et une adresse déjà prise se montre
 * sous le champ courriel plutôt qu'en message général.
 */
function serverFieldErrors(error: unknown): Partial<Record<keyof NewMember, string>> {
  if (!isApiError(error)) return {};
  const found: Partial<Record<keyof NewMember, string>> = {};
  for (const name of TEXT_FIELDS) {
    const reason = error.fieldErrors?.[name];
    if (reason) found[name] = reason;
  }
  if (error.code === ERROR_CODE.emailAlreadyUsed) found.couriel = error.message;
  return found;
}

/** Enregistrement d'un membre par le secrétaire général. */
export default function NewMemberScreen() {
  const router = useRouter();
  const positionTitle = usePositionTitle();
  const [form, setForm] = useState<NewMember>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof NewMember, string>>>({});
  const [created, setCreated] = useState<Member | null>(null);
  const creation = useAction((newValue: NewMember) => api.members.create(newValue), undefined, { localError: true });

  if (positionTitle !== 'SECRETAIRE_GENERAL') return <Redirect href={ROUTES.board.members} />;

  const field = (itemKey: keyof NewMember) => (value: string) => setForm((f) => ({ ...f, [itemKey]: value }));

  const approve = () => {
    const e: typeof fieldErrors = {};
    const phone = form.telephone.replace(/\s/g, '');
    if (!form.nom.trim()) e.nom = 'Le nom est obligatoire.';
    if (!/^\S+@\S+\.\S+$/.test(form.couriel.trim())) e.couriel = 'Adresse courriel invalide.';
    if (!PHONE_PATTERN.test(phone)) e.telephone = 'Numéro camerounais à 9 chiffres commençant par 6 ou 2 (ex. 690123456).';
    setFieldErrors(e);
    if (Object.keys(e).length > 0) return;
    creation.mutate(
      {
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        couriel: form.couriel.trim().toLowerCase(),
        telephone: phone,
        inscriptionPayee: form.inscriptionPayee,
      },
      {
        onSuccess: (member) => {
          setCreated(member);
          setForm(EMPTY);
        },
        onError: (error) => setFieldErrors((current) => ({ ...current, ...serverFieldErrors(error) })),
      }
    );
  };

  if (created) {
    return (
      <Page title="Membre enregistré" goBack>
        <Callout tone="success" title={fullName(created)} text="Le compte est créé. Notez le mot de passe provisoire maintenant : il n'est affiché qu'une fois, et le membre choisira le sien à la première connexion." />
        <Card style={{ gap: 0 }}>
          <InfoRow label="Identifiant (courriel)" value={created.couriel} />
          <InfoRow label="Mot de passe provisoire" value={created.motDePasseProvisoire ?? "— demandez-le au chef de groupe"} />
          <InfoRow label="Inscription" value={created.inscriptionPayee ? 'Déjà payée' : 'À payer à la première connexion'} />
        </Card>
        <Button label="Voir sa fiche" onPress={() => router.replace(memberProfile(created.id))} />
        <Button label="Enregistrer un autre membre" variant="secondary" onPress={() => setCreated(null)} />
      </Page>
    );
  }

  return (
    <>
      <Page title="Nouveau membre" subtitle="Enregistrement par le secrétaire général" goBack>
        <Section title="Identité">
          <Input label="Nom *" value={form.nom} onChangeText={field('nom')} error={fieldErrors.nom} autoCapitalize="words" />
          <Input label="Prénom" value={form.prenom} onChangeText={field('prenom')} autoCapitalize="words" />
        </Section>
        <Section title="Contact">
          <Input
            label="Adresse courriel *"
            value={form.couriel}
            onChangeText={field('couriel')}
            error={fieldErrors.couriel}
            keyboardType="email-address"
            hint="Elle servira d'identifiant de connexion."
          />
          <Input
            label="Téléphone *"
            value={form.telephone}
            onChangeText={field('telephone')}
            error={fieldErrors.telephone}
            keyboardType="phone-pad"
            placeholder="690123456"
          />
        </Section>
        <Section title="Inscription">
          <View style={styles.toggle}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Inscription déjà payée</Text>
              <Text style={styles.toggleHint}>
                Cochez seulement si le membre a déjà réglé son droit d’inscription en main propre.
              </Text>
            </View>
            <Switch
              value={form.inscriptionPayee}
              onValueChange={(v) => setForm((f) => ({ ...f, inscriptionPayee: v }))}
              trackColor={{ true: COLORS.primary, false: COLORS.gray[300] }}
            />
          </View>
        </Section>
        {creation.isError ? <Callout tone="error" text={describeError(creation.error)} /> : null}
        <Button label="Enregistrer le membre" onPress={approve} isLoading={creation.isPending} />
      </Page>
    </>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  toggleTitle: { fontSize: 14, fontWeight: '700', color: COLORS.gray[800] },
  toggleHint: { fontSize: 12, color: COLORS.gray[500], marginTop: 2 },
});
