import React from 'react';
import { Tabs } from 'expo-router';
import { BarreOnglets, type NomIconeOnglet } from '@/src/components/common/BarreOnglets';
import { useIntitule } from '@/src/store/authStore';
import type { IntitulePoste } from '@/src/api/types';

const TOUS: IntitulePoste[] = ['SECRETAIRE_GENERAL', 'TRESORIER', 'PRESIDENT', 'COMMISSAIRE_AUX_COMPTES'];

/** Cinq onglets au plus par rôle : chacun ne voit que ce qui relève de sa fonction. */
const ONGLETS: { name: string; title: string; icone: NomIconeOnglet; roles: IntitulePoste[] }[] = [
  { name: 'tableau-de-bord', title: 'Accueil', icone: 'grid', roles: TOUS },
  { name: 'membres', title: 'Membres', icone: 'users', roles: TOUS },
  {
    name: 'versements',
    title: 'Versements',
    icone: 'arrow-down-circle',
    roles: ['TRESORIER', 'PRESIDENT', 'COMMISSAIRE_AUX_COMPTES'],
  },
  { name: 'sorties', title: 'Sorties', icone: 'arrow-up-circle', roles: TOUS },
  { name: 'emprunts', title: 'Emprunts', icone: 'dollar-sign', roles: TOUS },
  { name: 'gestion', title: 'Gestion', icone: 'sliders', roles: ['SECRETAIRE_GENERAL'] },
];

export default function OngletsBureau() {
  const intitule = useIntitule();

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <BarreOnglets
          {...props}
          visibles={ONGLETS.filter((o) => intitule && o.roles.includes(intitule)).map((o) => o.name)}
          icones={Object.fromEntries(ONGLETS.map((o) => [o.name, o.icone]))}
        />
      )}
    >
      {ONGLETS.map((o) => (
        <Tabs.Screen
          key={o.name}
          name={o.name}
          options={{
            title: o.title,
            href: intitule && o.roles.includes(intitule) ? undefined : null,
          }}
        />
      ))}
    </Tabs>
  );
}
