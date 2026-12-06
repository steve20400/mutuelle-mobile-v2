import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input } from '@/src/components/ui';
import { Encart, Segments } from '@/src/components/kit';
import { Logo } from '@/src/components/common/Logo';
import { APP_NAME, COLORS } from '@/src/constants';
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
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const motDePasseRef = useRef<TextInput>(null);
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
    const evtShow = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const evtHide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const ouvert = Keyboard.addListener(evtShow, () => setClavierOuvert(true));
    const ferme = Keyboard.addListener(evtHide, () => setClavierOuvert(false));
    return () => {
      ouvert.remove();
      ferme.remove();
    };
  }, []);

  const defilerVersBas = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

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
    <KeyboardAvoidingView
      style={styles.kav}
      behavior="padding"
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: Math.max(24, insets.top + 16),
            paddingBottom: Math.max(24, insets.bottom + 16),
            justifyContent: clavierOuvert ? 'flex-start' : 'center',
          },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Logo taille={clavierOuvert ? 44 : 76} />
          <Text style={styles.appName}>{APP_NAME}</Text>
          {clavierOuvert ? null : (
            <Text style={styles.subtitle}>Épargne, solidarité et emprunts entre membres</Text>
          )}
        </View>

        <View style={styles.form}>
          <Text style={styles.title}>Connexion</Text>

          <Segments<TypeCompte>
            options={[
              { cle: 'membre', libelle: 'Je suis membre' },
              { cle: 'bureau', libelle: 'Je suis au bureau' },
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
            onSubmitEditing={() => motDePasseRef.current?.focus()}
          />

          <Input
            ref={motDePasseRef}
            label="Mot de passe"
            placeholder="Votre mot de passe"
            secureTextEntry={!voir}
            autoComplete="password"
            value={motDePasse}
            onChangeText={setMotDePasse}
            error={erreurs.motDePasse}
            returnKeyType="go"
            onFocus={defilerVersBas}
            onSubmitEditing={valider}
            rightIcon={
              <TouchableOpacity
                onPress={() => setVoir((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                <Ionicons name={voir ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.gray[400]} />
              </TouchableOpacity>
            }
          />

          {connexion.isError ? (
            <Encart ton="erreur" texte={messageErreur(connexion.error)} />
          ) : null}
          {lent ? (
            <Encart
              ton="attention"
              titre="Le serveur se réveille"
              texte="Il s'endort après 15 minutes sans visite (hébergement gratuit). Le réveil peut prendre jusqu'à 2 minutes : gardez l'application ouverte, la connexion se fera toute seule."
            />
          ) : null}

          <Button label="Se connecter" onPress={valider} isLoading={connexion.isPending} />

          <Text style={styles.aide}>{textes.aide}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  kav: {
    flex: 1,
    backgroundColor: COLORS.gray[50],
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    gap: 24,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  header: { alignItems: 'center', gap: 8 },
  appName: { fontSize: 24, fontWeight: '800', color: COLORS.primary },
  subtitle: { fontSize: 13, color: COLORS.gray[500], textAlign: 'center' },
  form: { gap: 16 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.gray[900] },
  aide: { fontSize: 12, color: COLORS.gray[500], textAlign: 'center', lineHeight: 18 },
});
