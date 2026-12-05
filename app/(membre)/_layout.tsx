import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@/src/store/authStore';

/** Espace réservé aux connexions « membre ». */
export default function EspaceMembreLayout() {
  const session = useAuthStore((s) => s.session);

  if (!session) return <Redirect href="/(auth)/login" />;
  if (session.type !== 'membre') return <Redirect href="/(bureau)/(onglets)/tableau-de-bord" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(onglets)" />
      <Stack.Screen name="activer" />
      <Stack.Screen name="inscription" />
    </Stack>
  );
}
