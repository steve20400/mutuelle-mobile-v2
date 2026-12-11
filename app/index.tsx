import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { COLORS } from '@/src/constants';
import { useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

/** Point d'entrée : connexion si personne n'est connecté, sinon code PIN puis espace du compte. */
export default function Index() {
  const etat = useAuthStore((s) => s.etat);

  if (etat === 'initialisation') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray[50] }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }
  return <Redirect href={etat === 'connecte' ? ROUTES.auth.pin : ROUTES.auth.connexion} />;
}
