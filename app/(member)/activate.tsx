import React, { useState } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { Button, Input } from '@/src/components/ui';
import { Page, Callout, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { describeError } from '@/src/api/client';
import { useSignOut } from '@/src/hooks/useAuth';
import { homeRouteFor, useAuthStore } from '@/src/store/authStore';
import { fullName } from '@/src/utils/labels';
import { ROUTES } from '@/src/navigation/routes';

/** Première connexion : le membre remplace le mot de passe provisoire, ce qui active son compte. */
export default function ActivateAccount() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const updateMember = useAuthStore((s) => s.updateMember);
  const signOut = useSignOut();
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirmation?: string }>({});

  const activation = useMutation({
    meta: { localError: true },
    mutationFn: (newValue: string) => api.members.changePassword(session!.member.id, newValue),
    onSuccess: async (response) => {
      await updateMember(response.data);
      const after = useAuthStore.getState().session;
      router.replace(homeRouteFor(after) as never);
    },
  });

  if (!session) return <Redirect href={ROUTES.auth.signIn} />;
  if (session.member.compteVerifie) return <Redirect href={homeRouteFor(session) as never} />;

  const approve = () => {
    const nextErrors: typeof fieldErrors = {};
    // Le mot de passe provisoire n'est plus comparé ici : il était écrit en dur dans
    // l'application, et il est désormais tiré au sort par le serveur — une comparaison locale
    // redeviendrait fausse au premier compte créé. Le serveur refuse de lui-même un mot de passe
    // identique à l'actuel (PASSWORD_SAME_AS_OLD), et son message s'affiche sous le champ.
    if (passwordInput.length < 8) nextErrors.password = 'Au moins 8 caractères.';
    if (confirmation !== passwordInput) nextErrors.confirmation = 'Les deux saisies ne correspondent pas.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) activation.mutate(passwordInput);
  };

  return (
    <>
      <Page title="Activez votre compte" subtitle={`Bienvenue, ${fullName(session.member)}`}>
        <Callout
          title="Étape 1 sur 2"
          text="Vous vous êtes connecté avec le mot de passe provisoire. Choisissez maintenant votre propre mot de passe : vous l'utiliserez à chaque connexion."
        />
        <Section title="Nouveau mot de passe">
          <Input
            label="Mot de passe"
            secureTextEntry
            value={passwordInput}
            onChangeText={setPasswordInput}
            error={fieldErrors.password}
            hint="Au moins 8 caractères. Évitez votre date de naissance ou votre nom."
          />
          <Input
            label="Confirmez le mot de passe"
            secureTextEntry
            value={confirmation}
            onChangeText={setConfirmation}
            error={fieldErrors.confirmation}
            onSubmitEditing={approve}
          />
          {activation.isError ? <Callout tone="error" text={describeError(activation.error)} /> : null}
          <Button label="Activer mon compte" onPress={approve} isLoading={activation.isPending} />
        </Section>
        <View>
          <Button label="Se déconnecter" variant="ghost" onPress={signOut} />
        </View>
      </Page>
    </>
  );
}
