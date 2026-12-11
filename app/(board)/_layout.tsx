import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { homeRouteFor, useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

/** Espace réservé aux connexions du bureau (SG, trésorier, président, commissaire aux comptes). */
export default function BoardLayout() {
  const session = useAuthStore((s) => s.session);

  if (!session) return <Redirect href={ROUTES.auth.signIn} />;
  if (session.type !== 'board') return <Redirect href={homeRouteFor(session) as never} />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="member/[id]" />
      <Stack.Screen name="new-member" />
    </Stack>
  );
}
