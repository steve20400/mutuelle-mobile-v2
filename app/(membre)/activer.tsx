import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { Button, Input } from '@/src/components/ui';
import { Ecran, Encart, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { messageErreur } from '@/src/api/client';
import { MOT_DE_PASSE_PROVISOIRE } from '@/src/constants';
import { useDeconnexion } from '@/src/hooks/useAuth';
import { destinationApresConnexion, useAuthStore } from '@/src/store/authStore';
import { nomComplet } from '@/src/utils/libelles';

/** Première connexion : le membre remplace le mot de passe provisoire, ce qui active son compte. */
export default function ActiverCompte() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const mettreAJourMembre = useAuthStore((s) => s.mettreAJourMembre);
  const deconnecter = useDeconnexion();
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreurs, setErreurs] = useState<{ motDePasse?: string; confirmation?: string }>({});

  const activation = useMutation({
    meta: { erreurLocale: true },
    mutationFn: (nouveau: string) => api.membres.modifierMotDePasse(session!.membre.id, nouveau),
    onSuccess: async (reponse) => {
      await mettreAJourMembre(reponse.data);
      const apres = useAuthStore.getState().session;
      router.replace(destinationApresConnexion(apres) as never);
    },
  });

  if (!session) return <Redirect href="/(auth)/login" />;
  if (session.membre.compteVerifie) return <Redirect href={destinationApresConnexion(session) as never} />;

  const valider = () => {
    const nouvelles: typeof erreurs = {};
    if (motDePasse.length < 8) nouvelles.motDePasse = 'Au moins 8 caractères.';
    else if (motDePasse === MOT_DE_PASSE_PROVISOIRE) {
      nouvelles.motDePasse = 'Choisissez un mot de passe différent du mot de passe provisoire.';
    }
    if (confirmation !== motDePasse) nouvelles.confirmation = 'Les deux saisies ne correspondent pas.';
    setErreurs(nouvelles);
    if (Object.keys(nouvelles).length === 0) activation.mutate(motDePasse);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ecran titre="Activez votre compte" sousTitre={`Bienvenue, ${nomComplet(session.membre)}`}>
        <Encart
          titre="Étape 1 sur 2"
          texte="Vous vous êtes connecté avec le mot de passe provisoire. Choisissez maintenant votre propre mot de passe : vous l'utiliserez à chaque connexion."
        />
        <Section titre="Nouveau mot de passe">
          <Input
            label="Mot de passe"
            secureTextEntry
            value={motDePasse}
            onChangeText={setMotDePasse}
            error={erreurs.motDePasse}
            hint="Au moins 8 caractères. Évitez votre date de naissance ou votre nom."
          />
          <Input
            label="Confirmez le mot de passe"
            secureTextEntry
            value={confirmation}
            onChangeText={setConfirmation}
            error={erreurs.confirmation}
            onSubmitEditing={valider}
          />
          {activation.isError ? <Encart ton="erreur" texte={messageErreur(activation.error)} /> : null}
          <Button label="Activer mon compte" onPress={valider} isLoading={activation.isPending} />
        </Section>
        <View>
          <Button label="Se déconnecter" variant="ghost" onPress={deconnecter} />
        </View>
      </Ecran>
    </KeyboardAvoidingView>
  );
}
