import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input } from '@/src/components/ui';
import { Encart, Segments } from '@/src/components/kit';
import { Logo } from '@/src/components/common/Logo';
import { COLORS } from '@/src/constants';
import { useConnexion } from '@/src/hooks/useAuth';
import { messageErreur } from '@/src/api/client';
import type { TypeCompte } from '@/src/store/authStore';

const TEXTES: Record<TypeCompte, { champ: string; exemple: string; aide: string }> = {
  membre: {
    champ: 'Adresse courriel',
    exemple: 'prenom.nom@exemple.com',
    aide: 'Première connexion : utilisez le mot de passe provisoire remis par le secrétaire général.',
  },
  bureau: {
    champ: 'Identifiant du poste',
    exemple: 'tresorier@mutuelle.cm',
    aide: 'Réservé au secrétaire général, au trésorier, au président et au commissaire aux comptes.',
  },
};

export default function LoginScreen() {
  const connexion = useConnexion();
  const [type, setType] = useState<TypeCompte>('membre');
  const [login, setLogin] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [voir, setVoir] = useState(false);
  const [erreurs, setErreurs] = useState<{ login?: string; motDePasse?: string }>({});
  const [lent, setLent] = useState(false);
  const [clavierOuvert, setClavierOuvert] = useState(false);

  // Clavier ouvert : l'en-tête se réduit pour que les champs restent visibles au-dessus du clavier.
  useEffect(() => {
    const ouvert = Keyboard.addListener('keyboardDidShow', () => setClavierOuvert(true));
    const ferme = Keyboard.addListener('keyboardDidHide', () => setClavierOuvert(false));
    return () => {
      ouvert.remove();
      ferme.remove();
    };
  }, []);

  // Au-delà de 6 secondes, on explique que le serveur gratuit se réveille.
  useEffect(() => {
    if (!connexion.isPending) {
      setLent(false);
      return;
    }
    const minuterie = setTimeout(() => setLent(true), 6000);
    return () => clearTimeout(minuterie);
  }, [connexion.isPending]);

  const textes = TEXTES[type];

  const valider = () => {
    const nouvelles: typeof erreurs = {};
    if (!login.trim()) nouvelles.login = `Saisissez votre ${textes.champ.toLowerCase()}.`;
    else if (type === 'membre' && !/^\S+@\S+\.\S+$/.test(login.trim())) {
      nouvelles.login = 'Adresse courriel invalide (exemple : prenom.nom@exemple.com).';
    }
    if (!motDePasse) nouvelles.motDePasse = 'Saisissez votre mot de passe.';
    setErreurs(nouvelles);
    if (Object.keys(nouvelles).length === 0) {
      connexion.mutate({ type, login, motDePasse });
    }
  };

  const changerType = (nouveau: TypeCompte) => {
    setType(nouveau);
    setErreurs({});
    connexion.reset();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: COLORS.white }} behavior="padding">
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.marque}>
          <Logo taille={40} />
          <View>
            <Text style={styles.marqueNom}>Mutuelle</Text>
            <Text style={styles.marqueEcole}>ENSPY</Text>
          </View>
        </View>

        {clavierOuvert ? null : (
          <View style={styles.accroche}>
            <Text style={styles.titre}>Bon retour{'\n'}parmi nous.</Text>
            <Text style={styles.sousTitre}>
              {type === 'membre'
                ? 'Épargnez, empruntez et suivez vos demandes, où que vous soyez.'
                : 'Validez les opérations et suivez la santé des caisses.'}
            </Text>
          </View>
        )}

        <View style={styles.form}>
          <Segments<TypeCompte>
            options={[
              { cle: 'membre', libelle: 'Membre' },
              { cle: 'bureau', libelle: 'Bureau' },
            ]}
            valeur={type}
            onChange={changerType}
          />

          <Input
            label={textes.champ}
            placeholder={textes.exemple}
            keyboardType="email-address"
            autoComplete={type === 'membre' ? 'email' : 'username'}
            autoCorrect={false}
            value={login}
            onChangeText={setLogin}
            error={erreurs.login}
            returnKeyType="next"
          />

          <Input
            label="Mot de passe"
            placeholder="Votre mot de passe"
            secureTextEntry={!voir}
            autoComplete="password"
            value={motDePasse}
            onChangeText={setMotDePasse}
            error={erreurs.motDePasse}
            returnKeyType="go"
            onSubmitEditing={valider}
            rightIcon={
              <TouchableOpacity
                onPress={() => setVoir((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                <Ionicons name={voir ? 'eye-off-outline' : 'eye-outline'} size={21} color={COLORS.gray[600]} />
              </TouchableOpacity>
            }
          />

          <View style={styles.aideLigne}>
            <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
            <Text style={styles.aide}>{textes.aide}</Text>
          </View>

          {connexion.isError ? <Encart ton="erreur" texte={messageErreur(connexion.error)} /> : null}
          {lent ? (
            <Encart
              ton="attention"
              titre="Le serveur se réveille"
              texte="Il s'endort après 15 minutes sans visite (hébergement gratuit). Le réveil peut prendre jusqu'à 2 minutes : gardez l'application ouverte, la connexion se fera toute seule."
            />
          ) : null}
        </View>

        <View style={{ flex: 1 }} />
        <Button label="Se connecter" onPress={valider} isLoading={connexion.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.white,
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 34,
    gap: 24,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  marque: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  marqueNom: { fontSize: 19, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.5, lineHeight: 21 },
  marqueEcole: { fontSize: 10, fontWeight: '700', color: COLORS.primary, letterSpacing: 3 },
  accroche: { gap: 8, marginTop: 12 },
  titre: { fontSize: 34, fontWeight: '800', color: COLORS.ink, letterSpacing: -1, lineHeight: 38 },
  sousTitre: { fontSize: 16, color: COLORS.gray[600], lineHeight: 23 },
  form: { gap: 16 },
  aideLigne: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 2 },
  aide: { flex: 1, fontSize: 13, color: COLORS.gray[600], lineHeight: 19 },
});
