import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Button, Card, Input } from '@/src/components/ui';
import { Ecran, Encart, LigneInfo, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { messageErreur } from '@/src/api/client';
import type { Membre, NouveauMembre } from '@/src/api/types';
import { COLORS, MOT_DE_PASSE_PROVISOIRE } from '@/src/constants';
import { useAction } from '@/src/hooks/useDonnees';
import { useIntitule } from '@/src/store/authStore';
import { nomComplet } from '@/src/utils/libelles';

const VIDE: NouveauMembre = { nom: '', prenom: '', couriel: '', telephone: '', inscriptionPayee: false };
const TELEPHONE = /^(?:\+?237)?[26]\d{8}$/;

/** Enregistrement d'un membre par le secrétaire général. */
export default function NouveauMembreEcran() {
  const router = useRouter();
  const intitule = useIntitule();
  const [form, setForm] = useState<NouveauMembre>(VIDE);
  const [erreurs, setErreurs] = useState<Partial<Record<keyof NouveauMembre, string>>>({});
  const [cree, setCree] = useState<Membre | null>(null);
  const creation = useAction((nouveau: NouveauMembre) => api.membres.creer(nouveau), undefined, { erreurLocale: true });

  if (intitule !== 'SECRETAIRE_GENERAL') return <Redirect href="/(bureau)/(onglets)/membres" />;

  const champ = (cle: keyof NouveauMembre) => (valeur: string) => setForm((f) => ({ ...f, [cle]: valeur }));

  const valider = () => {
    const e: typeof erreurs = {};
    const telephone = form.telephone.replace(/\s/g, '');
    if (!form.nom.trim()) e.nom = 'Le nom est obligatoire.';
    if (!/^\S+@\S+\.\S+$/.test(form.couriel.trim())) e.couriel = 'Adresse courriel invalide.';
    if (!TELEPHONE.test(telephone)) e.telephone = 'Numéro camerounais à 9 chiffres commençant par 6 ou 2 (ex. 690123456).';
    setErreurs(e);
    if (Object.keys(e).length > 0) return;
    creation.mutate(
      {
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        couriel: form.couriel.trim().toLowerCase(),
        telephone,
        inscriptionPayee: form.inscriptionPayee,
      },
      {
        onSuccess: (membre) => {
          setCree(membre);
          setForm(VIDE);
        },
      }
    );
  };

  if (cree) {
    return (
      <Ecran titre="Membre enregistré" retour>
        <Encart ton="succes" titre={nomComplet(cree)} texte="Le compte est créé. Transmettez ces identifiants au membre : il choisira son propre mot de passe à la première connexion." />
        <Card style={{ gap: 0 }}>
          <LigneInfo libelle="Identifiant (courriel)" valeur={cree.couriel} />
          <LigneInfo libelle="Mot de passe provisoire" valeur={MOT_DE_PASSE_PROVISOIRE} />
          <LigneInfo libelle="Inscription" valeur={cree.inscriptionPayee ? 'Déjà payée' : 'À payer à la première connexion'} />
        </Card>
        <Button label="Voir sa fiche" onPress={() => router.replace({ pathname: '/(bureau)/fiche/[id]', params: { id: cree.id } })} />
        <Button label="Enregistrer un autre membre" variant="secondary" onPress={() => setCree(null)} />
      </Ecran>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ecran titre="Nouveau membre" sousTitre="Enregistrement par le secrétaire général" retour>
        <Section titre="Identité">
          <Input label="Nom *" value={form.nom} onChangeText={champ('nom')} error={erreurs.nom} autoCapitalize="words" />
          <Input label="Prénom" value={form.prenom} onChangeText={champ('prenom')} autoCapitalize="words" />
        </Section>
        <Section titre="Contact">
          <Input
            label="Adresse courriel *"
            value={form.couriel}
            onChangeText={champ('couriel')}
            error={erreurs.couriel}
            keyboardType="email-address"
            hint="Elle servira d'identifiant de connexion."
          />
          <Input
            label="Téléphone *"
            value={form.telephone}
            onChangeText={champ('telephone')}
            error={erreurs.telephone}
            keyboardType="phone-pad"
            placeholder="690123456"
          />
        </Section>
        <Section titre="Inscription">
          <View style={styles.interrupteur}>
            <View style={{ flex: 1 }}>
              <Text style={styles.interrupteurTitre}>Inscription déjà payée</Text>
              <Text style={styles.interrupteurAide}>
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
        {creation.isError ? <Encart ton="erreur" texte={messageErreur(creation.error)} /> : null}
        <Button label="Enregistrer le membre" onPress={valider} isLoading={creation.isPending} />
      </Ecran>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  interrupteur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  interrupteurTitre: { fontSize: 14, fontWeight: '700', color: COLORS.gray[800] },
  interrupteurAide: { fontSize: 12, color: COLORS.gray[500], marginTop: 2 },
});
