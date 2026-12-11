import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { destinationApresConnexion, useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

/** Espace réservé aux connexions du bureau (SG, trésorier, président, commissaire aux comptes). */
export default function EspaceBureauLayout() {
  const session = useAuthStore((s) => s.session);

  if (!session) return <Redirect href={ROUTES.auth.connexion} />;
  if (session.type !== 'bureau') return <Redirect href={destinationApresConnexion(session) as never} />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(onglets)" />
      <Stack.Screen name="fiche/[id]" />
      <Stack.Screen name="nouveau-membre" />
    </Stack>
  );
}
