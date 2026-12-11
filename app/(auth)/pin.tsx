import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, PIN_LENGTH } from '@/src/constants';
import { Logo } from '@/src/components/common/Logo';
import { savePIN, verifyPIN, hasPIN } from '@/src/hooks/usePIN';
import { useForgotPIN } from '@/src/hooks/useAuth';
import { destinationApresConnexion, useAuthStore } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { ROUTES } from '@/src/navigation/routes';

type Mode = 'loading' | 'create' | 'confirm' | 'verify';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export default function PinScreen() {
  const router = useRouter();
  const forgotPIN = useForgotPIN();
  const session = useAuthStore((s) => s.session);
  const entrer = () => router.replace(destinationApresConnexion(session) as never);

  const [mode, setMode] = useState<Mode>('loading');
  const [pin, setPin] = useState('');
  const [pinToConfirm, setPinToConfirm] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    hasPIN().then((exists) => {
      setMode(exists ? 'verify' : 'create');
    });
  }, []);

  const title =
    mode === 'create'
      ? 'Créez votre code PIN'
      : mode === 'confirm'
      ? 'Confirmez votre code PIN'
      : 'Saisissez votre code PIN';

  const subtitle =
    mode === 'create'
      ? 'Ce code protège l\'accès à l\'application sur ce téléphone'
      : mode === 'confirm'
      ? 'Saisissez à nouveau le même code'
      : 'Entrez votre code PIN pour continuer';

  const handleKey = async (key: string) => {
    setError('');

    if (key === 'del') {
      setPin((p) => p.slice(0, -1));
      return;
    }

    if (!key) return;

    const newPin = pin + key;
    setPin(newPin);

    if (newPin.length < PIN_LENGTH) return;

    // PIN complet
    if (mode === 'create') {
      setPinToConfirm(newPin);
      setPin('');
      setMode('confirm');
      return;
    }

    if (mode === 'confirm') {
      if (newPin === pinToConfirm) {
        await savePIN(newPin);
        entrer();
      } else {
        setError('Les deux codes ne correspondent pas. Recommencez.');
        setPin('');
        setPinToConfirm('');
        setMode('create');
      }
      return;
    }

    if (mode === 'verify') {
      const ok = await verifyPIN(newPin);
      if (ok) {
        entrer();
      } else {
        setError('Code PIN incorrect. Réessayez.');
        setPin('');
      }
    }
  };

  const handleForgot = async () => {
    const ok = await confirmer({
      titre: 'Code PIN oublié',
      message: 'Vous allez être déconnecté et devrez vous reconnecter pour créer un nouveau code PIN.',
      destructif: true,
    });
    if (ok) await forgotPIN();
  };

  if (!session) return <Redirect href={ROUTES.auth.connexion} />;

  if (mode === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.white} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
    <View style={styles.container}>
      <View style={styles.header}>
        <Logo taille={64} variante="sombre" />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      <View style={styles.dotsContainer}>
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length ? styles.dotFilled : styles.dotEmpty,
            ]}
          />
        ))}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.keypad}>
        {KEYS.map((key, i) => {
          if (key === '') return <View key={i} style={styles.keyEmpty} />;

          if (key === 'del') {
            return (
              <TouchableOpacity
                key={i}
                style={styles.key}
                onPress={() => handleKey('del')}
                activeOpacity={0.7}
              >
                <Ionicons name="backspace-outline" size={28} color={COLORS.white} />
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={i}
              style={styles.key}
              onPress={() => handleKey(key)}
              activeOpacity={0.7}
            >
              <Text style={styles.keyText}>{key}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {mode === 'verify' && (
        <TouchableOpacity onPress={handleForgot} style={styles.forgotBtn}>
          <Text style={styles.forgotText}>Code PIN oublié ?</Text>
        </TouchableOpacity>
      )}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.dark },
  screen: {
    flex: 1,
    backgroundColor: COLORS.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    padding: 32,
    gap: 32,
  },
  header: { alignItems: 'center', gap: 8 },
  title: { fontSize: 22, fontWeight: '600', color: COLORS.white, textAlign: 'center', letterSpacing: -0.3 },
  subtitle: { fontSize: 15, color: '#E0CFC2', textAlign: 'center' },
  dotsContainer: { flexDirection: 'row', gap: 16 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  dotFilled: { backgroundColor: '#FED7AA' },
  dotEmpty: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  error: { color: '#FDA4AF', fontSize: 14, textAlign: 'center', fontWeight: '600' },
  keypad: {
    // 3 touches × 72 + 2 espacements × 12 = 240 → toujours 3 colonnes
    width: 270,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 18,
  },
  key: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyEmpty: { width: 78, height: 78 },
  keyText: { fontSize: 30, fontWeight: '500', color: COLORS.white },
  forgotBtn: { marginTop: 8 },
  forgotText: { color: '#FDBA74', fontSize: 15, fontWeight: '600' },
});
