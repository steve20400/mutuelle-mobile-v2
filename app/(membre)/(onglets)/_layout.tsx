import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/src/constants';
import { useAuthStore } from '@/src/store/authStore';

type Icone = React.ComponentProps<typeof Ionicons>['name'];

const ONGLETS: { name: string; title: string; icone: Icone; iconeActive: Icone }[] = [
  { name: 'accueil', title: 'Accueil', icone: 'home-outline', iconeActive: 'home' },
  { name: 'mes-versements', title: 'Versements', icone: 'wallet-outline', iconeActive: 'wallet' },
  { name: 'mes-emprunts', title: 'Emprunts', icone: 'cash-outline', iconeActive: 'cash' },
  { name: 'mes-demandes', title: 'Aides et retraits', icone: 'hand-left-outline', iconeActive: 'hand-left' },
];

export default function OngletsMembre() {
  const membre = useAuthStore((s) => s.session?.membre);

  // Tant que le compte n'est pas activé et l'inscription réglée, le membre reste dans le parcours d'accueil.
  if (membre && !membre.compteVerifie) return <Redirect href="/(membre)/activer" />;
  if (membre && !membre.inscriptionPayee) return <Redirect href="/(membre)/inscription" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray[400],
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      {ONGLETS.map((o) => (
        <Tabs.Screen
          key={o.name}
          name={o.name}
          options={{
            title: o.title,
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons name={focused ? o.iconeActive : o.icone} size={size} color={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
