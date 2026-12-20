import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { TabIcon, useTabBarOptions, type TabIconName } from '@/src/components/common/TabIcon';
import { useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

const TABS: { name: string; title: string; glyph: TabIconName }[] = [
  { name: 'home', title: 'Accueil', glyph: 'home' },
  { name: 'payments', title: 'Versements', glyph: 'credit-card' },
  { name: 'loans', title: 'Emprunts', glyph: 'dollar-sign' },
  { name: 'requests', title: 'Aides et retraits', glyph: 'heart' },
];

export default function MemberTabs() {
  const member = useAuthStore((s) => s.session?.member);
  const tabBarOptions = useTabBarOptions();

  // Tant que le compte n'est pas activé et l'inscription réglée, le membre reste dans le parcours d'accueil.
  if (member && !member.compteVerifie) return <Redirect href={ROUTES.member.activation} />;
  if (member && !member.inscriptionPayee) return <Redirect href={ROUTES.member.registration} />;

  return (
    <Tabs
      screenOptions={tabBarOptions}
    >
      {TABS.map((o) => (
        <Tabs.Screen
          key={o.name}
          name={o.name}
          options={{
            title: o.title,
            tabBarIcon: ({ focused, color }) => <TabIcon name={o.glyph} active={focused} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
