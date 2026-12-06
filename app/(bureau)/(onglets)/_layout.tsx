import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/src/constants';
import { useIntitule } from '@/src/store/authStore';
import type { IntitulePoste } from '@/src/api/types';

type Icone = React.ComponentProps<typeof Ionicons>['name'];

const TOUS: IntitulePoste[] = ['SECRETAIRE_GENERAL', 'TRESORIER', 'PRESIDENT', 'COMMISSAIRE_AUX_COMPTES'];

/** Cinq onglets au plus par rôle : chacun ne voit que ce qui relève de sa fonction. */
const ONGLETS: { name: string; title: string; icone: Icone; iconeActive: Icone; roles: IntitulePoste[] }[] = [
  { name: 'tableau-de-bord', title: 'Accueil', icone: 'grid-outline', iconeActive: 'grid', roles: TOUS },
  { name: 'membres', title: 'Membres', icone: 'people-outline', iconeActive: 'people', roles: TOUS },
  {
    name: 'versements',
    title: 'Versements',
    icone: 'arrow-down-circle-outline',
    iconeActive: 'arrow-down-circle',
    roles: ['TRESORIER', 'PRESIDENT', 'COMMISSAIRE_AUX_COMPTES'],
  },
  { name: 'sorties', title: 'Sorties', icone: 'arrow-up-circle-outline', iconeActive: 'arrow-up-circle', roles: TOUS },
  { name: 'emprunts', title: 'Emprunts', icone: 'cash-outline', iconeActive: 'cash', roles: TOUS },
  { name: 'gestion', title: 'Gestion', icone: 'settings-outline', iconeActive: 'settings', roles: ['SECRETAIRE_GENERAL'] },
];

export default function OngletsBureau() {
  const intitule = useIntitule();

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
            href: intitule && o.roles.includes(intitule) ? undefined : null,
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons name={focused ? o.iconeActive : o.icone} size={size} color={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
