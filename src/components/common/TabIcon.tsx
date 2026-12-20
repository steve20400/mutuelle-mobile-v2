import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/src/constants';

export type TabIconName = React.ComponentProps<typeof Feather>['name'];

/** Icône d'onglet au trait fin ; l'onglet actif est posé sur une pastille teintée. */
export function TabIcon({ name: lastName, active, color: tint }: { name: TabIconName; active: boolean; color: string }) {
  return (
    <View style={[styles.chip, active && styles.chipActive]}>
      <Feather name={lastName} size={21} color={tint} />
    </View>
  );
}

/** Hauteur de la barre d'onglets, sans la barre de navigation du téléphone. */
const TAB_BAR_HEIGHT = 64;

/**
 * Réglages communs des barres d'onglets membre et bureau.
 *
 * L'application s'affiche bord à bord (edgeToEdgeEnabled) : elle dessine aussi sous la barre
 * de navigation d'Android (retour, accueil, applications récentes). Une hauteur fixe annule la
 * marge que React Navigation ajoute pour cette barre, et les onglets passaient dessous : on ajoute
 * donc la hauteur de la zone système du bas (insets.bottom) à la hauteur et au retrait du bas.
 */
export function useTabBarOptions() {
  const { bottom } = useSafeAreaInsets();
  return {
    headerShown: false,
    tabBarActiveTintColor: COLORS.primary,
    tabBarInactiveTintColor: COLORS.gray[500],
    tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const, marginTop: 2 },
    tabBarStyle: {
      backgroundColor: COLORS.white,
      borderTopColor: COLORS.gray[200],
      height: TAB_BAR_HEIGHT + bottom,
      paddingTop: 6,
      paddingBottom: bottom,
    },
  };
}

const styles = StyleSheet.create({
  chip: { width: 54, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  chipActive: { backgroundColor: '#E3E9F2' },
});
