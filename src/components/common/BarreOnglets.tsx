import React, { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/src/constants';

export type NomIconeOnglet = React.ComponentProps<typeof Feather>['name'];

/**
 * Barre d'onglets flottante (maquette ENSPY) : une pastille posée au-dessus du contenu, onglet actif
 * sur fond orange pâle. Elle disparaît quand le clavier est ouvert pour ne jamais couvrir un champ.
 */
export function BarreOnglets({
  state,
  descriptors,
  navigation,
  visibles,
  icones,
}: BottomTabBarProps & { visibles: string[]; icones: Record<string, NomIconeOnglet> }) {
  const { bottom } = useSafeAreaInsets();
  const [clavier, setClavier] = useState(false);

  useEffect(() => {
    const ouvert = Keyboard.addListener('keyboardDidShow', () => setClavier(true));
    const ferme = Keyboard.addListener('keyboardDidHide', () => setClavier(false));
    return () => {
      ouvert.remove();
      ferme.remove();
    };
  }, []);

  if (clavier) return null;

  return (
    <View pointerEvents="box-none" style={[styles.conteneur, { bottom: Math.max(bottom, 10) + 6 }]}>
      <View style={styles.barre} accessibilityRole="tablist">
        {state.routes
          .filter((route) => visibles.includes(route.name))
          .map((route) => {
            const actif = state.routes[state.index]?.key === route.key;
            const { options } = descriptors[route.key];
            const libelle = options.title ?? route.name;
            const aller = () => {
              const evenement = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!actif && !evenement.defaultPrevented) navigation.navigate(route.name);
            };
            return (
              <TouchableOpacity
                key={route.key}
                onPress={aller}
                style={[styles.onglet, actif && styles.ongletActif]}
                accessibilityRole="tab"
                accessibilityState={{ selected: actif }}
                accessibilityLabel={libelle}
                activeOpacity={0.7}
              >
                <Feather name={icones[route.name] ?? 'circle'} size={21} color={actif ? COLORS.primary : COLORS.gray[600]} />
                <Text style={[styles.libelle, { color: actif ? COLORS.primary : COLORS.gray[600] }]} numberOfLines={1}>
                  {libelle}
                </Text>
              </TouchableOpacity>
            );
          })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: { position: 'absolute', left: 16, right: 16 },
  barre: {
    height: 66,
    borderRadius: 33,
    backgroundColor: 'rgba(255,255,255,0.97)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 2,
    shadowColor: '#1C1917',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  onglet: { flex: 1, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', gap: 3 },
  ongletActif: { backgroundColor: COLORS.primaryTint },
  libelle: { fontSize: 11, fontWeight: '600' },
});
