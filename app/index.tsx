import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { COLORS } from '@/src/constants';
import { useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

/** Point d'entrée : connexion si personne n'est connecté, sinon code PIN puis espace du compte. */
export default function Index() {
  const state = useAuthStore((s) => s.status);

  if (state === 'initializing') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.gray[50] }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }
  return <Redirect href={state === 'signed-in' ? ROUTES.auth.pin : ROUTES.auth.signIn} />;
}
