import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

/** Espace réservé aux connexions « membre ». */
export default function MemberLayout() {
  const session = useAuthStore((s) => s.session);

  if (!session) return <Redirect href={ROUTES.auth.signIn} />;
  if (session.type !== 'member') return <Redirect href={ROUTES.board.dashboard} />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="activate" />
      <Stack.Screen name="registration" />
    </Stack>
  );
}
