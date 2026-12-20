import React from 'react';
import { Tabs } from 'expo-router';
import { TabIcon, useTabBarOptions, type TabIconName } from '@/src/components/common/TabIcon';
import { usePositionTitle } from '@/src/store/authStore';
import type { PositionTitle } from '@/src/api/types';

const ALL: PositionTitle[] = ['SECRETAIRE_GENERAL', 'TRESORIER', 'PRESIDENT', 'COMMISSAIRE_AUX_COMPTES'];

/** Cinq onglets au plus par rôle : chacun ne voit que ce qui relève de sa fonction. */
const TABS: { name: string; title: string; glyph: TabIconName; roles: PositionTitle[] }[] = [
  { name: 'dashboard', title: 'Accueil', glyph: 'grid', roles: ALL },
  { name: 'members', title: 'Membres', glyph: 'users', roles: ALL },
  {
    name: 'payments',
    title: 'Versements',
    glyph: 'arrow-down-circle',
    roles: ['TRESORIER', 'PRESIDENT', 'COMMISSAIRE_AUX_COMPTES'],
  },
  { name: 'disbursements', title: 'Sorties', glyph: 'arrow-up-circle', roles: ALL },
  { name: 'loans', title: 'Emprunts', glyph: 'dollar-sign', roles: ALL },
  { name: 'management', title: 'Gestion', glyph: 'sliders', roles: ['SECRETAIRE_GENERAL'] },
];

export default function BoardTabs() {
  const positionTitle = usePositionTitle();
  const tabBarOptions = useTabBarOptions();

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
            href: positionTitle && o.roles.includes(positionTitle) ? undefined : null,
            tabBarIcon: ({ focused, color }) => <TabIcon name={o.glyph} active={focused} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
