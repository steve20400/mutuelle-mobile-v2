import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { queryClient } from '@/src/lib/queryClient';
import { useAuthStore } from '@/src/store/authStore';
import { ToastProvider } from '@/src/components/common/ToastProvider';
import { GlobalLoader } from '@/src/components/common/Loader';
import { NetworkBanner } from '@/src/components/common/NetworkBanner';
import { AnimatedSplash } from '@/src/components/common/AnimatedSplash';
import { LockScreen } from '@/src/components/common/LockScreen';
import { useAppLock } from '@/src/hooks/useAppLock';
import { amorcerReveil } from '@/src/api/client';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  useAppLock();
  const initialize = useAuthStore((s) => s.initialize);
  const verrouille = useAuthStore((s) => s.isLocked && s.isAuthenticated);
  const [pret, setPret] = useState(false);
  const [splashTermine, setSplashTermine] = useState(false);

  // Retour au premier plan : les données périmées sont relues (validation faite entre-temps par le bureau).
  useEffect(() => {
    const abonnement = AppState.addEventListener('change', (etat) => focusManager.setFocused(etat === 'active'));
    return () => abonnement.remove();
  }, []);

  useEffect(() => {
    amorcerReveil();
    initialize()
      .catch(() => undefined)
      .finally(() => {
        void SplashScreen.hideAsync().catch(() => undefined);
        setPret(true);
      });
  }, [initialize]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(membre)" />
            <Stack.Screen name="(bureau)" />
            <Stack.Screen name="compte" options={{ presentation: 'card' }} />
          </Stack>
          <LockScreen visible={verrouille} />
          <ToastProvider />
          <GlobalLoader />
          {pret && !splashTermine && <AnimatedSplash onDone={() => setSplashTermine(true)} />}
          <NetworkBanner />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
