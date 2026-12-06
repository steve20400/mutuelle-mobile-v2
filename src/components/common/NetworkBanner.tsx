import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNetworkStore } from '@/src/store/networkStore';

/** Hauteur réservée à la barre d'onglets : la pastille se pose juste au-dessus. */
const ESPACE_ONGLETS = 72;

/**
 * Signale la perte de connexion sans rien masquer : une pastille posée en bas de l'écran,
 * au-dessus de la barre d'onglets, qui laisse l'en-tête et le bouton du profil accessibles.
 * Elle ne capte aucun toucher et disparaît dès qu'une requête aboutit de nouveau.
 */
export function NetworkBanner() {
  const isOffline = useNetworkStore((s) => s.isOffline);
  const { bottom } = useSafeAreaInsets();
  const apparition = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(apparition, {
      toValue: isOffline ? 1 : 0,
      useNativeDriver: true,
      speed: 18,
      bounciness: 0,
    }).start();
  }, [isOffline, apparition]);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityElementsHidden={!isOffline}
      style={[
        styles.pastille,
        {
          bottom: bottom + ESPACE_ONGLETS,
          opacity: apparition,
          transform: [{ translateY: apparition.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
      ]}
    >
      <Feather name="wifi-off" size={15} color="#FCA5A5" />
      <Text style={styles.texte}>Hors connexion · nouvel essai automatique</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pastille: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: 'rgba(17,24,39,0.92)',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    zIndex: 9999,
  },
  texte: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
});
