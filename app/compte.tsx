import React, { useState } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Button, Card, Input } from '@/src/components/ui';
import { Ecran, Encart, LigneInfo, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { adresseServeur, messageErreur } from '@/src/api/client';
import { clearPIN } from '@/src/hooks/usePIN';
import { useDeconnexion } from '@/src/hooks/useAuth';
import { roleDe, useAuthStore } from '@/src/store/authStore';
import { useToast } from '@/src/store/toastStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatDate } from '@/src/utils/format';
import { LIBELLE_ROLE, RESUME_ROLE, nomComplet } from '@/src/utils/libelles';
import { ROUTES } from '@/src/navigation/routes';

export default function MonCompte() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const lock = useAuthStore((s) => s.lock);
  const deconnecter = useDeconnexion();

  if (!session) return <Redirect href={ROUTES.auth.connexion} />;
  const role = roleDe(session);
  const { membre, poste } = session;

  const surDeconnexion = async () => {
    const ok = await confirmer({
      titre: 'Se déconnecter',
      message: 'Vous devrez saisir à nouveau votre identifiant et votre mot de passe.',
      confirmer: 'Se déconnecter',
      destructif: true,
    });
    if (ok) await deconnecter();
  };

  const changerPin = async () => {
    const ok = await confirmer({
      titre: 'Changer le code PIN',
      message: 'Vous allez choisir un nouveau code PIN pour ce téléphone.',
    });
    if (!ok) return;
    await clearPIN();
    router.replace(ROUTES.auth.pin);
  };

  return (
    <Ecran titre="Mon compte" sousTitre={role ? LIBELLE_ROLE[role] : undefined} retour>
      <Section titre="Identité">
        <Card style={{ gap: 0 }}>
          <LigneInfo libelle="Nom" valeur={nomComplet(membre)} />
          <LigneInfo libelle="Courriel" valeur={membre.couriel} />
          <LigneInfo libelle="Téléphone" valeur={membre.telephone} />
          {membre.dateCreation ? <LigneInfo libelle="Membre depuis" valeur={formatDate(membre.dateCreation)} /> : null}
        </Card>
      </Section>

      {poste ? (
        <Section titre="Poste au bureau">
          <Encart texte={RESUME_ROLE[poste.intitule]} />
          <Card style={{ gap: 0 }}>
            <LigneInfo libelle="Poste" valeur={LIBELLE_ROLE[poste.intitule]} />
            <LigneInfo libelle="Identifiant de connexion" valeur={poste.login} />
            {poste.description ? <LigneInfo libelle="Description" valeur={poste.description} /> : null}
          </Card>
        </Section>
      ) : (
        <ChangerMotDePasse membreId={membre.id} />
      )}

      <Section titre="Sécurité sur ce téléphone">
        <View style={{ gap: 10 }}>
          <Button label="Verrouiller maintenant" variant="secondary" onPress={lock} />
          <Button label="Changer le code PIN" variant="secondary" onPress={changerPin} />
          <Button label="Se déconnecter" variant="danger" onPress={surDeconnexion} />
        </View>
      </Section>

      <Section titre="À propos">
        <Card style={{ gap: 0 }}>
          <LigneInfo libelle="Version de l'application" valeur={Constants.expoConfig?.version ?? '-'} />
          <LigneInfo libelle="Serveur" valeur={adresseServeur().replace(/^https?:\/\//, '')} />
        </Card>
      </Section>
    </Ecran>
  );
}

function ChangerMotDePasse({ membreId }: { membreId: string }) {
  const toast = useToast();
  const [ancien, setAncien] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState<string>();

  const modification = useMutation({
    meta: { erreurLocale: true },
    mutationFn: () => api.membres.modifierMotDePasse(membreId, nouveau, ancien),
    onSuccess: () => {
      setAncien('');
      setNouveau('');
      setConfirmation('');
      toast.success('Mot de passe modifié.');
    },
  });

  const valider = () => {
    if (!ancien) return setErreur('Saisissez votre mot de passe actuel.');
    if (nouveau.length < 8) return setErreur('Le nouveau mot de passe doit contenir au moins 8 caractères.');
    if (nouveau !== confirmation) return setErreur('Les deux saisies du nouveau mot de passe ne correspondent pas.');
    setErreur(undefined);
    modification.mutate();
  };

  return (
    <Section titre="Changer mon mot de passe">
      <Input label="Mot de passe actuel" secureTextEntry value={ancien} onChangeText={setAncien} />
      <Input label="Nouveau mot de passe" secureTextEntry value={nouveau} onChangeText={setNouveau} hint="Au moins 8 caractères." />
      <Input label="Confirmez le nouveau mot de passe" secureTextEntry value={confirmation} onChangeText={setConfirmation} />
      {erreur ? <Encart ton="erreur" texte={erreur} /> : null}
      {modification.isError ? <Encart ton="erreur" texte={messageErreur(modification.error)} /> : null}
      <Button label="Enregistrer le nouveau mot de passe" onPress={valider} isLoading={modification.isPending} />
    </Section>
  );
}
