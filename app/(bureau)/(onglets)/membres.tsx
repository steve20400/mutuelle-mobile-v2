import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input } from '@/src/components/ui';
import { Ecran, EtatRequete, Ligne, Section, Segments, Vide } from '@/src/components/kit';
import { COLORS } from '@/src/constants';
import { useMembres } from '@/src/hooks/useDonnees';
import { useIntitule } from '@/src/store/authStore';
import type { Membre } from '@/src/api/types';
import { nomComplet, situationMembre } from '@/src/utils/libelles';
import { ROUTES, ficheMembre } from '@/src/navigation/routes';

type Filtre = 'tous' | 'regle' | 'dus';

const enRegle = (m: Membre) => m.inscriptionPayee && Number(m.detteSolidarite) <= 0;

export default function Membres() {
  const router = useRouter();
  const intitule = useIntitule();
  const membres = useMembres();
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<Filtre>('tous');

  const liste = membres.data ?? [];
  const terme = recherche.trim().toLowerCase();
  const affiches = liste
    .filter((m) => (filtre === 'tous' ? true : filtre === 'regle' ? enRegle(m) : !enRegle(m)))
    .filter(
      (m) =>
        !terme ||
        nomComplet(m).toLowerCase().includes(terme) ||
        m.couriel.toLowerCase().includes(terme) ||
        m.telephone.includes(terme)
    )
    .sort((a, b) => nomComplet(a).localeCompare(nomComplet(b), 'fr'));

  return (
    <Ecran titre="Membres" sousTitre={`${liste.length} membres enregistrés`} actualiser={[membres.refetch]}>
      {intitule === 'SECRETAIRE_GENERAL' ? (
        <Button
          label="Enregistrer un nouveau membre"
          leftIcon={<Ionicons name="person-add-outline" size={18} color={COLORS.white} />}
          onPress={() => router.push(ROUTES.bureau.nouveauMembre)}
        />
      ) : null}

      <Input
        placeholder="Rechercher par nom, courriel ou téléphone"
        value={recherche}
        onChangeText={setRecherche}
        leftIcon={<Ionicons name="search" size={18} color={COLORS.gray[400]} />}
      />
      <Segments<Filtre>
        options={[
          { cle: 'tous', libelle: 'Tous' },
          { cle: 'regle', libelle: 'En règle' },
          { cle: 'dus', libelle: 'Cotisations dues' },
        ]}
        valeur={filtre}
        onChange={setFiltre}
      />

      <Section titre={`${affiches.length} résultat${affiches.length > 1 ? 's' : ''}`}>
        <EtatRequete nombre={5} requete={membres}>
          {affiches.length === 0 ? (
            <Vide texte="Aucun membre ne correspond à la recherche." />
          ) : (
            affiches.map((m) => (
              <Ligne
                key={m.id}
                titre={nomComplet(m)}
                sousTitre={`${m.telephone} · ${m.couriel}`}
                pastille={situationMembre(m)}
                onPress={() => router.push(ficheMembre(m.id))}
              />
            ))
          )}
        </EtatRequete>
      </Section>
    </Ecran>
  );
}
