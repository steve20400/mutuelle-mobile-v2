import React from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Ecran, Encart, Grille, Section, Tuile } from '@/src/components/kit';
import { SkeletonLine } from '@/src/components/common/Loader';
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
  const repartition = [
    { nom: 'Épargnes · emprunts et retraits', valeur: Number(p?.caisseEpargnes ?? 0), couleur: '#F97A00' },
    { nom: 'Solidarités · aides', valeur: Number(p?.caisseSolidarites ?? 0), couleur: '#FDBA74' },
    { nom: 'Inscriptions', valeur: Number(p?.caisseInscriptions ?? 0), couleur: '#FED7AA' },
  ];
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
          <View style={styles.caisses}>
            <Text style={styles.caissesLibelle}>Total des trois caisses</Text>
            {parametres.isLoading ? (
              <SkeletonLine width={220} height={36} style={{ backgroundColor: 'rgba(255,255,255,0.18)' }} />
            ) : (
              <Text style={styles.caissesTotal}>{formatCurrency(totalCaisses)}</Text>
            )}
            <View style={styles.repartition} accessibilityLabel="Répartition entre les trois caisses">
              {repartition.map((c) => (
                <View key={c.nom} style={{ flex: Math.max(c.valeur, 0.0001), backgroundColor: c.couleur }} />
              ))}
            </View>
            {repartition.map((c) => (
              <View key={c.nom} style={styles.legende}>
                <View style={[styles.pastille, { backgroundColor: c.couleur }]} />
                <Text style={styles.legendeNom}>{c.nom}</Text>
                <Text style={styles.legendeValeur}>{formatCurrency(c.valeur)}</Text>
              </View>
            ))}
          </View>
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

const styles = StyleSheet.create({
  caisses: { backgroundColor: COLORS.ink, borderRadius: 26, padding: 20, gap: 12 },
  caissesLibelle: { color: '#D9C2B0', fontSize: 13, fontWeight: '600' },
  caissesTotal: { color: COLORS.white, fontSize: 36, fontWeight: '800', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  repartition: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 },
  legende: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pastille: { width: 10, height: 10, borderRadius: 3 },
  legendeNom: { flex: 1, color: '#E7DDD5', fontSize: 14 },
  legendeValeur: { color: COLORS.white, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
