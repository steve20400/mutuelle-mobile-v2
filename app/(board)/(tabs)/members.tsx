import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input } from '@/src/components/ui';
import { Page, QueryStatus, Row, Section, Segments, Empty } from '@/src/components/kit';
import { COLORS } from '@/src/constants';
import { useMembers } from '@/src/hooks/useData';
import { usePositionTitle } from '@/src/store/authStore';
import type { Member } from '@/src/api/types';
import { fullName, memberStatus } from '@/src/utils/labels';
import { ROUTES, memberProfile } from '@/src/navigation/routes';

type Filter = 'all' | 'settled' | 'owing';

const upToDate = (m: Member) => m.inscriptionPayee && Number(m.detteSolidarite) <= 0;

export default function Members() {
  const router = useRouter();
  const positionTitle = usePositionTitle();
  const members = useMembers();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const list = members.data ?? [];
  const term = search.trim().toLowerCase();
  const shown = list
    .filter((m) => (filter === 'all' ? true : filter === 'settled' ? upToDate(m) : !upToDate(m)))
    .filter(
      (m) =>
        !term ||
        fullName(m).toLowerCase().includes(term) ||
        m.couriel.toLowerCase().includes(term) ||
        m.telephone.includes(term)
    )
    .sort((a, b) => fullName(a).localeCompare(fullName(b), 'fr'));

  return (
    <Page title="Membres" subtitle={`${list.length} membres enregistrés`} refresh={[members.refetch]}>
      {positionTitle === 'SECRETAIRE_GENERAL' ? (
        <Button
          label="Enregistrer un nouveau membre"
          leftIcon={<Ionicons name="person-add-outline" size={18} color={COLORS.white} />}
          onPress={() => router.push(ROUTES.board.newMember)}
        />
      ) : null}

      <Input
        placeholder="Rechercher par nom, courriel ou téléphone"
        value={search}
        onChangeText={setSearch}
        leftIcon={<Ionicons name="search" size={18} color={COLORS.gray[400]} />}
      />
      <Segments<Filter>
        options={[
          { itemKey: 'all', label: 'Tous' },
          { itemKey: 'settled', label: 'En règle' },
          { itemKey: 'owing', label: 'Cotisations dues' },
        ]}
        value={filter}
        onChange={setFilter}
      />

      <Section title={`${shown.length} résultat${shown.length > 1 ? 's' : ''}`}>
        <QueryStatus count={5} request={members}>
          {shown.length === 0 ? (
            <Empty text="Aucun membre ne correspond à la recherche." />
          ) : (
            shown.map((m) => (
              <Row
                key={m.id}
                title={fullName(m)}
                subtitle={`${m.telephone} · ${m.couriel}`}
                chip={memberStatus(m)}
                onPress={() => router.push(memberProfile(m.id))}
              />
            ))
          )}
        </QueryStatus>
      </Section>
    </Page>
  );
}
