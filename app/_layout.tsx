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
import { useScreenProtection } from '@/src/hooks/useScreenProtection';
import { loadServerSetting, primeServerWakeUp } from '@/src/api/client';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  useAppLock();
  useScreenProtection();
  const initialize = useAuthStore((s) => s.initialize);
  const locked = useAuthStore((s) => s.isLocked && s.isAuthenticated);
  const [loan, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  // Retour au premier plan : les données périmées sont relues (validation faite entre-temps par le bureau).
  useEffect(() => {
    const appStateSubscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => appStateSubscription.remove();
  }, []);

  useEffect(() => {
    // L'adresse choisie à la connexion (ordinateur de démonstration) passe avant le réveil
    void loadServerSetting().then(primeServerWakeUp);
    initialize()
      .catch(() => undefined)
      .finally(() => {
        void SplashScreen.hideAsync().catch(() => undefined);
        setReady(true);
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
            <Stack.Screen name="(member)" />
            <Stack.Screen name="(board)" />
            <Stack.Screen name="account" options={{ presentation: 'card' }} />
          </Stack>
          <LockScreen visible={locked} />
          <ToastProvider />
          <GlobalLoader />
          {loan && !splashDone && <AnimatedSplash onDone={() => setSplashDone(true)} />}
          <NetworkBanner />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
