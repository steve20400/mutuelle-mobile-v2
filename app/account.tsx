import React, { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Button, Card, Input } from '@/src/components/ui';
import { Page, Callout, InfoRow, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { activeServerUrl, describeError } from '@/src/api/client';
import { clearPIN } from '@/src/hooks/usePIN';
import {
  loadScreenProtectionSetting,
  saveScreenProtectionSetting,
} from '@/src/hooks/useScreenProtection';
import { useSignOut } from '@/src/hooks/useAuth';
import { COLORS } from '@/src/constants';
import { roleOf, useAuthStore } from '@/src/store/authStore';
import { useToast } from '@/src/store/toastStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatDate } from '@/src/utils/format';
import { ROLE_LABELS, ROLE_SUMMARIES, fullName } from '@/src/utils/labels';
import { ROUTES } from '@/src/navigation/routes';

export default function MyAccount() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const lock = useAuthStore((s) => s.lock);
  const signOut = useSignOut();

  if (!session) return <Redirect href={ROUTES.auth.signIn} />;
  const role = roleOf(session);
  const { member, position: position } = session;

  const onSignOut = async () => {
    const ok = await askConfirmation({
      title: 'Se déconnecter',
      message: 'Vous devrez saisir à nouveau votre identifiant et votre mot de passe.',
      confirmLabel: 'Se déconnecter',
      destructive: true,
    });
    if (ok) await signOut();
  };

  const changePin = async () => {
    const ok = await askConfirmation({
      title: 'Changer le code PIN',
      message: 'Vous allez choisir un nouveau code PIN pour ce téléphone.',
    });
    if (!ok) return;
    await clearPIN();
    router.replace(ROUTES.auth.pin);
  };

  return (
    <Page title="Mon compte" subtitle={role ? ROLE_LABELS[role] : undefined} goBack>
      <Section title="Identité">
        <Card style={{ gap: 0 }}>
          <InfoRow label="Nom" value={fullName(member)} />
          <InfoRow label="Courriel" value={member.couriel} />
          <InfoRow label="Téléphone" value={member.telephone} />
          {member.dateCreation ? <InfoRow label="Membre depuis" value={formatDate(member.dateCreation)} /> : null}
        </Card>
      </Section>

      {position ? (
        <Section title="Poste au bureau">
          <Callout text={ROLE_SUMMARIES[position.intitule]} />
          <Card style={{ gap: 0 }}>
            <InfoRow label="Poste" value={ROLE_LABELS[position.intitule]} />
            <InfoRow label="Identifiant de connexion" value={position.login} />
            {position.description ? <InfoRow label="Description" value={position.description} /> : null}
          </Card>
        </Section>
      ) : (
        <ChangePassword membreId={member.id} />
      )}

      <Section title="Sécurité sur ce téléphone">
        <ScreenProtectionToggle />
        <View style={{ gap: 10 }}>
          <Button label="Verrouiller maintenant" variant="secondary" onPress={lock} />
          <Button label="Changer le code PIN" variant="secondary" onPress={changePin} />
          <Button label="Se déconnecter" variant="danger" onPress={onSignOut} />
        </View>
      </Section>

      <Section title="À propos">
        <Card style={{ gap: 0 }}>
          <InfoRow label="Version de l'application" value={Constants.expoConfig?.version ?? '-'} />
          <InfoRow label="Serveur" value={activeServerUrl().replace(/^https?:\/\//, '')} />
        </Card>
      </Section>
    </Page>
  );
}

function ScreenProtectionToggle() {
  const toast = useToast();
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void loadScreenProtectionSetting()
      .then((value) => {
        if (active) setEnabled(value);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggle = async (next: boolean) => {
    setEnabled(next);
    await saveScreenProtectionSetting(next);
    toast.success(
      next
        ? 'Protection renforcée activée.'
        : 'Protection renforcée désactivée. Les captures d’écran sont à nouveau possibles.',
    );
  };

  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.gray[900] }}>
          Protection renforcée
        </Text>
        <Text style={{ fontSize: 13, lineHeight: 18, color: COLORS.gray[600] }}>
          Rend la vignette des applications récentes noire sur Android 12 et moins. Si vous
          l’activez, vous ne pourrez plus faire de captures ni d’enregistrements d’écran.
        </Text>
      </View>
      <Switch
        value={enabled}
        disabled={!ready}
        onValueChange={toggle}
        trackColor={{ false: COLORS.gray[300], true: COLORS.primary }}
        thumbColor={COLORS.white}
        accessibilityLabel="Activer la protection renforcée"
      />
    </Card>
  );
}

function ChangePassword({ membreId: memberId }: { membreId: string }) {
  const toast = useToast();
  const [previous, setPrevious] = useState('');
  const [newValue, setNewValue] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errorText, setErrorText] = useState<string>();

  const modification = useMutation({
    meta: { localError: true },
    mutationFn: () => api.members.changePassword(memberId, newValue, previous),
    onSuccess: () => {
      setPrevious('');
      setNewValue('');
      setConfirmation('');
      toast.success('Mot de passe modifié.');
    },
  });

  const approve = () => {
    if (!previous) return setErrorText('Saisissez votre mot de passe actuel.');
    if (newValue.length < 8) return setErrorText('Le nouveau mot de passe doit contenir au moins 8 caractères.');
    if (newValue !== confirmation) return setErrorText('Les deux saisies du nouveau mot de passe ne correspondent pas.');
    setErrorText(undefined);
    modification.mutate();
  };

  return (
    <Section title="Changer mon mot de passe">
      <Input label="Mot de passe actuel" secureTextEntry value={previous} onChangeText={setPrevious} />
      <Input label="Nouveau mot de passe" secureTextEntry value={newValue} onChangeText={setNewValue} hint="Au moins 8 caractères." />
      <Input label="Confirmez le nouveau mot de passe" secureTextEntry value={confirmation} onChangeText={setConfirmation} />
      {errorText ? <Callout tone="error" text={errorText} /> : null}
      {modification.isError ? <Callout tone="error" text={describeError(modification.error)} /> : null}
      <Button label="Enregistrer le nouveau mot de passe" onPress={approve} isLoading={modification.isPending} />
    </Section>
  );
}
