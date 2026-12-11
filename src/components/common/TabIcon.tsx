import React from 'react';
import { StyleSheet, View } from 'react-native';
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

/** Réglages communs des barres d'onglets membre et bureau. */
export const TAB_BAR_OPTIONS = {
  headerShown: false,
  tabBarActiveTintColor: COLORS.primary,
  tabBarInactiveTintColor: COLORS.gray[500],
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const, marginTop: 2 },
  tabBarStyle: { backgroundColor: COLORS.white, borderTopColor: COLORS.gray[200], height: 64, paddingTop: 6 },
};

const styles = StyleSheet.create({
  chip: { width: 54, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  chipActive: { backgroundColor: '#E3E9F2' },
});
