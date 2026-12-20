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
import { APP_NAME, COLORS } from '@/src/constants';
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
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 24 + bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Logo size={keyboardOpen ? 44 : 76} />
          <Text style={styles.appName}>{APP_NAME}</Text>
          {keyboardOpen ? null : (
            <Text style={styles.subtitle}>Épargne, solidarité et emprunts entre membres</Text>
          )}
        </View>

        <View style={styles.form}>
          <Text style={styles.title}>Connexion</Text>

          <Segments<AccountType>
            options={[
              { itemKey: 'member', label: 'Je suis membre' },
              { itemKey: 'board', label: 'Je suis au bureau' },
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
                <Ionicons name={reveal ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.gray[400]} />
              </TouchableOpacity>
            }
          />

          {signIn.isError ? (
            <Callout tone="error" text={describeError(signIn.error)} />
          ) : null}
          {slow ? (
            <Callout
              tone="warning"
              title="Le serveur se réveille"
              text="Il s'endort après 15 minutes sans visite (hébergement gratuit). Le réveil peut prendre jusqu'à 2 minutes : gardez l'application ouverte, la connexion se fera toute seule."
            />
          ) : null}

          <Button label="Se connecter" onPress={submitForm} isLoading={signIn.isPending} />

          <Text style={styles.hint}>{texts.hint}</Text>
          <ServerSetting />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.gray[50],
    padding: 24,
    justifyContent: 'center',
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
  hint: { fontSize: 12, color: COLORS.gray[500], textAlign: 'center', lineHeight: 18 },
});
