import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { IconeOnglet, OPTIONS_BARRE, type NomIconeOnglet } from '@/src/components/common/IconeOnglet';
import { useAuthStore } from '@/src/store/authStore';
import { ROUTES } from '@/src/navigation/routes';

const ONGLETS: { name: string; title: string; icone: NomIconeOnglet }[] = [
  { name: 'accueil', title: 'Accueil', icone: 'home' },
  { name: 'mes-versements', title: 'Versements', icone: 'credit-card' },
  { name: 'mes-emprunts', title: 'Emprunts', icone: 'dollar-sign' },
  { name: 'mes-demandes', title: 'Aides et retraits', icone: 'heart' },
];

export default function OngletsMembre() {
  const membre = useAuthStore((s) => s.session?.membre);

  // Tant que le compte n'est pas activé et l'inscription réglée, le membre reste dans le parcours d'accueil.
  if (membre && !membre.compteVerifie) return <Redirect href={ROUTES.membre.activation} />;
  if (membre && !membre.inscriptionPayee) return <Redirect href={ROUTES.membre.inscription} />;

  return (
    <Tabs
      screenOptions={OPTIONS_BARRE}
    >
      {ONGLETS.map((o) => (
        <Tabs.Screen
          key={o.name}
          name={o.name}
          options={{
            title: o.title,
            tabBarIcon: ({ focused, color }) => <IconeOnglet nom={o.icone} actif={focused} couleur={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
