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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Input } from '@/src/components/ui';
import { Callout, Segments } from '@/src/components/kit';
import { Logo } from '@/src/components/common/Logo';
import { ServerSetting } from '@/src/components/common/ServerSetting';
import { COLORS } from '@/src/constants';
import { useSignIn } from '@/src/hooks/useAuth';
import { describeError } from '@/src/api/client';
import type { AccountType } from '@/src/store/authStore';

const TEXTS: Record<AccountType, { field: string; example: string; hint: string }> = {
  member: {
    field: 'Adresse courriel',
    example: 'prenom.nom@exemple.com',
    hint: 'Première connexion : utilisez le mot de passe provisoire remis par le secrétaire général.',
  },
  board: {
    field: 'Identifiant du poste',
    example: 'tresorier@mutuelle.cm',
    hint: 'Réservé au secrétaire général, au trésorier, au président et au commissaire aux comptes.',
  },
};

export default function LoginScreen() {
  const signIn = useSignIn();
  const { bottom } = useSafeAreaInsets();
  const [type, setType] = useState<AccountType>('member');
  const [login, setLogin] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [reveal, setReveal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ login?: string; password?: string }>({});
  const [slow, setSlow] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Clavier ouvert : l'en-tête se réduit pour que les champs restent visibles au-dessus du clavier.
  useEffect(() => {
    const isOpen = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const closed = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      isOpen.remove();
      closed.remove();
    };
  }, []);

  // Au-delà de 6 secondes, on explique que le serveur gratuit se réveille.
  useEffect(() => {
    if (!signIn.isPending) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, [signIn.isPending]);

  const texts = TEXTS[type];

  const submitForm = () => {
    const nextErrors: typeof fieldErrors = {};
    if (!login.trim()) nextErrors.login = `Saisissez votre ${texts.field.toLowerCase()}.`;
    else if (type === 'member' && !/^\S+@\S+\.\S+$/.test(login.trim())) {
      nextErrors.login = 'Adresse courriel invalide (exemple : prenom.nom@exemple.com).';
    }
    if (!passwordInput) nextErrors.password = 'Saisissez votre mot de passe.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      signIn.mutate({ type, login, password: passwordInput });
    }
  };

  const changeType = (newValue: AccountType) => {
    setType(newValue);
    setFieldErrors({});
    signIn.reset();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: COLORS.white }} behavior="padding">
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 34 + bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <Logo size={40} />
          <View>
            <Text style={styles.brandName}>Mutuelle</Text>
            <Text style={styles.brandSchool}>ENSPY</Text>
          </View>
        </View>

        {keyboardOpen ? null : (
          <View style={styles.tagline}>
            <Text style={styles.title}>Bon retour{'\n'}parmi nous.</Text>
            <Text style={styles.subtitle}>
              {type === 'member'
                ? 'Épargnez, empruntez et suivez vos demandes, où que vous soyez.'
                : 'Validez les opérations et suivez la santé des caisses.'}
            </Text>
          </View>
        )}

        <View style={styles.form}>
          <Segments<AccountType>
            options={[
              { itemKey: 'member', label: 'Membre' },
              { itemKey: 'board', label: 'Bureau' },
            ]}
            value={type}
            onChange={changeType}
          />

          <Input
            label={texts.field}
            placeholder={texts.example}
            keyboardType="email-address"
            autoComplete={type === 'member' ? 'email' : 'username'}
            autoCorrect={false}
            value={login}
            onChangeText={setLogin}
            error={fieldErrors.login}
            returnKeyType="next"
          />

          <Input
            label="Mot de passe"
            placeholder="Votre mot de passe"
            secureTextEntry={!reveal}
            autoComplete="password"
            value={passwordInput}
            onChangeText={setPasswordInput}
            error={fieldErrors.password}
            returnKeyType="go"
            onSubmitEditing={submitForm}
            rightIcon={
              <TouchableOpacity
                onPress={() => setReveal((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={reveal ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                <Ionicons name={reveal ? 'eye-off-outline' : 'eye-outline'} size={21} color={COLORS.gray[600]} />
              </TouchableOpacity>
            }
          />

          <View style={styles.hintRow}>
            <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
            <Text style={styles.hint}>{texts.hint}</Text>
          </View>

          {signIn.isError ? <Callout tone="error" text={describeError(signIn.error)} /> : null}
          {slow ? (
            <Callout
              tone="warning"
              title="Le serveur se réveille"
              text="Il s'endort après 15 minutes sans visite (hébergement gratuit). Le réveil peut prendre jusqu'à 2 minutes : gardez l'application ouverte, la connexion se fera toute seule."
            />
          ) : null}
          <ServerSetting />
        </View>

        <View style={{ flex: 1 }} />
        <Button label="Se connecter" onPress={submitForm} isLoading={signIn.isPending} />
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
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontSize: 19, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.5, lineHeight: 21 },
  brandSchool: { fontSize: 10, fontWeight: '700', color: COLORS.primary, letterSpacing: 3 },
  tagline: { gap: 8, marginTop: 12 },
  title: { fontSize: 34, fontWeight: '800', color: COLORS.ink, letterSpacing: -1, lineHeight: 38 },
  subtitle: { fontSize: 16, color: COLORS.gray[600], lineHeight: 23 },
  form: { gap: 16 },
  hintRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 2 },
  hint: { flex: 1, fontSize: 13, color: COLORS.gray[600], lineHeight: 19 },
});
