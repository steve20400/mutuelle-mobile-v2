import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,

  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, PIN_LENGTH } from '@/src/constants';
import { Logo } from '@/src/components/common/Logo';
import { verifyPIN } from '@/src/hooks/usePIN';
import { useAuthStore } from '@/src/store/authStore';
import { useForgotPIN } from '@/src/hooks/useAuth';
import { askConfirmation } from '@/src/utils/confirm';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

interface LockScreenProps {
  visible: boolean;
}

export function LockScreen({ visible }: LockScreenProps) {
  const unlock = useAuthStore((s) => s.unlock);
  const forgotPIN = useForgotPIN();

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  // Reset state each time the lock activates
  useEffect(() => {
    if (visible) {
      setPin('');
      setError('');
    }
  }, [visible]);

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

    const ok = await verifyPIN(newPin);
    if (ok) {
      unlock();
    } else {
      setError('Code PIN incorrect. Réessayez.');
      setPin('');
    }
  };

  const handleForgot = async () => {
    const ok = await askConfirmation({
      title: 'Code PIN oublié',
      message: 'Vous allez être déconnecté et devrez vous reconnecter pour créer un nouveau code PIN.',
      destructive: true,
    });
    if (ok) await forgotPIN();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      // Prevent Android hardware back from dismissing the lock
      onRequestClose={() => {}}
    >
      <StatusBar backgroundColor={COLORS.dark} barStyle="light-content" />
      <View style={styles.screen}>
      <View style={styles.container}>
        {/* Logo */}
        <View style={styles.header}>
          <Logo size={64} variant="dark" />
          <Text style={styles.title}>Application verrouillée</Text>
          <Text style={styles.subtitle}>Entrez votre code PIN pour continuer</Text>
        </View>

        {/* PIN dots */}
        <View style={styles.dots}>
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i < pin.length ? styles.dotFilled : styles.dotEmpty]}
            />
          ))}
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}

        {/* Keypad */}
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

        {/* Forgot PIN */}
        <TouchableOpacity onPress={handleForgot} style={styles.forgotBtn}>
          <Text style={styles.forgotText}>Code PIN oublié ?</Text>
        </TouchableOpacity>
      </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  dots: { flexDirection: 'row', gap: 16 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  dotFilled: { backgroundColor: '#FED7AA' },
  dotEmpty: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  error: { color: '#FDA4AF', fontSize: 14, textAlign: 'center', fontWeight: '600' },
  keypad: {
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
