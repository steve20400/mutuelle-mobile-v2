import React from 'react';
import { useRouter } from 'expo-router';
import { Ecran, Encart, Grille, Section, Tuile } from '@/src/components/kit';
import { COLORS } from '@/src/constants';
import {
  useExerciceEnCours,
  useMembres,
  useParametres,
  useRemboursementsEnAttente,
  useSortiesEnAttenteSg,
  useSortiesEnAttenteTr,
  useTousPrets,
  useVersementsEnAttente,
} from '@/src/hooks/useDonnees';
import { useAuthStore, useIntitule } from '@/src/store/authStore';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { LIBELLE_ROLE, RESUME_ROLE, nomComplet, pretEnRetard } from '@/src/utils/libelles';
import { messageErreur } from '@/src/api/client';

export default function TableauDeBord() {
  const router = useRouter();
  const intitule = useIntitule();
  const occupant = useAuthStore((s) => s.session?.membre);
  const estSg = intitule === 'SECRETAIRE_GENERAL';
  const estTr = intitule === 'TRESORIER';

  const parametres = useParametres();
  const exercice = useExerciceEnCours();
  const membres = useMembres();
  const prets = useTousPrets();
  const sortiesSg = useSortiesEnAttenteSg(estSg);
  const sortiesTr = useSortiesEnAttenteTr(estTr);
  const versements = useVersementsEnAttente(estTr);
  const remboursements = useRemboursementsEnAttente(estTr);

  const p = parametres.data;
  const totalCaisses =
    Number(p?.caisseInscriptions ?? 0) + Number(p?.caisseSolidarites ?? 0) + Number(p?.caisseEpargnes ?? 0);
  const listeMembres = membres.data ?? [];
  const enRegle = listeMembres.filter((m) => m.inscriptionPayee && Number(m.detteSolidarite) <= 0).length;
  const pretsEnCours = (prets.data ?? []).filter((x) => x.statut !== 'rembourse');
  const encours = pretsEnCours.reduce((somme, x) => somme + Number(x.montantARembourser ?? 0), 0);
  const enRetard = pretsEnCours.filter(pretEnRetard).length;

  return (
    <Ecran
      titre={intitule ? LIBELLE_ROLE[intitule] : 'Bureau'}
      sousTitre={occupant ? nomComplet(occupant) : undefined}
      actualiser={[
        parametres.refetch,
        exercice.refetch,
        membres.refetch,
        prets.refetch,
        ...(estSg ? [sortiesSg.refetch] : []),
        ...(estTr ? [sortiesTr.refetch, versements.refetch, remboursements.refetch] : []),
      ]}
    >
      {intitule ? <Encart texte={RESUME_ROLE[intitule]} /> : null}

      {exercice.isSuccess && !exercice.data ? (
        <Encart
          ton="attention"
          titre="Aucun exercice ouvert"
          texte="Les versements, aides, retraits et emprunts sont bloqués tant qu'aucun exercice n'est ouvert."
          action={estSg ? { libelle: 'Ouvrir un exercice', onPress: () => router.push('/(bureau)/(onglets)/gestion') } : undefined}
        />
      ) : exercice.data ? (
        <Encart ton="succes" texte={`Exercice en cours depuis le ${formatDate(exercice.data.dateOuverture)}.`} />
      ) : null}

      {estSg || estTr ? (
        <Section titre="À traiter">
          <Grille>
            {estSg ? (
              <Tuile
                libelle="Demandes à examiner"
                valeur={String(sortiesSg.data?.length ?? 0)}
                icone="document-text-outline"
                couleur={(sortiesSg.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                chargement={sortiesSg.isLoading}
                onPress={() => router.push('/(bureau)/(onglets)/sorties')}
              />
            ) : null}
            {estSg ? (
              <Tuile
                libelle="Emprunts en retard"
                valeur={String(enRetard)}
                icone="alarm-outline"
                couleur={enRetard > 0 ? COLORS.error : COLORS.primary}
                chargement={prets.isLoading}
                onPress={() => router.push('/(bureau)/(onglets)/emprunts')}
              />
            ) : null}
            {estTr ? (
              <Tuile
                libelle="Versements à valider"
                valeur={String(versements.data?.length ?? 0)}
                icone="arrow-down-circle-outline"
                couleur={(versements.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                chargement={versements.isLoading}
                onPress={() => router.push('/(bureau)/(onglets)/versements')}
              />
            ) : null}
            {estTr ? (
              <Tuile
                libelle="Sorties à payer"
                valeur={String(sortiesTr.data?.length ?? 0)}
                icone="arrow-up-circle-outline"
                couleur={(sortiesTr.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                chargement={sortiesTr.isLoading}
                onPress={() => router.push('/(bureau)/(onglets)/sorties')}
              />
            ) : null}
            {estTr ? (
              <Tuile
                libelle="Remboursements à valider"
                valeur={String(remboursements.data?.length ?? 0)}
                icone="repeat-outline"
                couleur={(remboursements.data?.length ?? 0) > 0 ? COLORS.warning : COLORS.primary}
                chargement={remboursements.isLoading}
                onPress={() => router.push('/(bureau)/(onglets)/emprunts')}
              />
            ) : null}
          </Grille>
        </Section>
      ) : null}

      <Section titre="Caisses">
        {parametres.isError ? (
          <Encart
            ton="erreur"
            titre="Caisses indisponibles"
            texte={messageErreur(parametres.error)}
            action={{ libelle: 'Réessayer', onPress: () => void parametres.refetch() }}
          />
        ) : (
          <Grille>
            <Tuile
              libelle="Total des caisses"
              valeur={formatCurrency(totalCaisses)}
              icone="business-outline"
              chargement={parametres.isLoading}
            />
            <Tuile
              libelle="Épargnes"
              valeur={formatCurrency(p?.caisseEpargnes)}
              icone="wallet-outline"
              aide="Prête aux emprunts et aux retraits"
              chargement={parametres.isLoading}
            />
            <Tuile
              libelle="Solidarités"
              valeur={formatCurrency(p?.caisseSolidarites)}
              icone="heart-outline"
              aide="Finance les aides"
              chargement={parametres.isLoading}
            />
            <Tuile
              libelle="Inscriptions"
              valeur={formatCurrency(p?.caisseInscriptions)}
              icone="person-add-outline"
              chargement={parametres.isLoading}
            />
          </Grille>
        )}
      </Section>

      <Section titre="Membres et emprunts">
        <Grille>
          <Tuile
            libelle="Membres"
            valeur={String(listeMembres.length)}
            icone="people-outline"
            aide={membres.isLoading ? undefined : `${enRegle} en règle de cotisations`}
            chargement={membres.isLoading}
            onPress={() => router.push('/(bureau)/(onglets)/membres')}
          />
          <Tuile
            libelle="Emprunts en cours"
            valeur={String(pretsEnCours.length)}
            icone="cash-outline"
            aide={prets.isLoading ? undefined : `${formatCurrency(encours)} à rembourser`}
            chargement={prets.isLoading}
            onPress={() => router.push('/(bureau)/(onglets)/emprunts')}
          />
          {!estSg ? (
            <Tuile
              libelle="Emprunts en retard"
              valeur={String(enRetard)}
              icone="alarm-outline"
              couleur={enRetard > 0 ? COLORS.error : COLORS.primary}
              chargement={prets.isLoading}
              onPress={() => router.push('/(bureau)/(onglets)/emprunts')}
            />
          ) : null}
        </Grille>
      </Section>
    </Ecran>
  );
}