import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { TabBar, type TabIconName } from '@/src/components/common/TabBar';
import { useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

const TABS: { name: string; title: string; glyph: TabIconName }[] = [
  { name: 'home', title: 'Accueil', glyph: 'home' },
  { name: 'payments', title: 'Épargne', glyph: 'credit-card' },
  { name: 'loans', title: 'Emprunts', glyph: 'dollar-sign' },
  { name: 'requests', title: 'Aides', glyph: 'heart' },
];

export default function MemberTabs() {
  const member = useAuthStore((s) => s.session?.member);

  // Tant que le compte n'est pas activé et l'inscription réglée, le membre reste dans le parcours d'accueil.
  if (member && !member.compteVerifie) return <Redirect href={ROUTES.member.activation} />;
  if (member && !member.inscriptionPayee) return <Redirect href={ROUTES.member.registration} />;

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <TabBar
          {...props}
          visible={TABS.map((o) => o.name)}
          icons={Object.fromEntries(TABS.map((o) => [o.name, o.glyph]))}
        />
      )}
    >
      {TABS.map((o) => (
        <Tabs.Screen
          key={o.name}
          name={o.name}
          options={{
            title: o.title,
          }}
        />
      ))}
    </Tabs>
  );
}
