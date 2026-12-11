import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

/** Espace réservé aux connexions « membre ». */
export default function EspaceMembreLayout() {
  const session = useAuthStore((s) => s.session);

  if (!session) return <Redirect href={ROUTES.auth.connexion} />;
  if (session.type !== 'membre') return <Redirect href={ROUTES.bureau.tableauDeBord} />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(onglets)" />
      <Stack.Screen name="activer" />
      <Stack.Screen name="inscription" />
    </Stack>
  );
}
