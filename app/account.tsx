import React, { useState } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Button, Card, Input } from '@/src/components/ui';
import { Page, Callout, InfoRow, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { activeServerUrl, describeError } from '@/src/api/client';
import { clearPIN } from '@/src/hooks/usePIN';
import { useSignOut } from '@/src/hooks/useAuth';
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
      askConfirmation: 'Se déconnecter',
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
