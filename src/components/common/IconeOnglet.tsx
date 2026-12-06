import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/src/constants';

export type NomIconeOnglet = React.ComponentProps<typeof Feather>['name'];

/** Icône d'onglet au trait fin ; l'onglet actif est posé sur une pastille teintée. */
export function IconeOnglet({ nom, actif, couleur }: { nom: NomIconeOnglet; actif: boolean; couleur: string }) {
  return (
    <View style={[styles.pastille, actif && styles.pastilleActive]}>
      <Feather name={nom} size={21} color={couleur} />
    </View>
  );
}

/** Réglages communs des barres d'onglets membre et bureau. */
export const OPTIONS_BARRE = {
  headerShown: false,
  tabBarActiveTintColor: COLORS.primary,
  tabBarInactiveTintColor: COLORS.gray[500],
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const, marginTop: 2 },
  tabBarStyle: { backgroundColor: COLORS.white, borderTopColor: COLORS.gray[200], height: 64, paddingTop: 6 },
};

const styles = StyleSheet.create({
  pastille: { width: 54, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  pastilleActive: { backgroundColor: '#E3E9F2' },
});
