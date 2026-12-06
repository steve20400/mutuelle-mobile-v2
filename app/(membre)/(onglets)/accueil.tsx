import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/src/components/ui';
import { Ecran, Encart, Grille, Ligne, Section, Tuile, Vide } from '@/src/components/kit';
import { SkeletonGroupe, SkeletonLine } from '@/src/components/common/Loader';
import { COLORS } from '@/src/constants';
import {
  useExerciceEnCours,
  useMembreConnecte,
  useParametres,
  usePretsDuMembre,
  useSolde,
  useSortiesDuMembre,
  useVersementsDuMembre,
} from '@/src/hooks/useDonnees';
import { useAuthStore } from '@/src/store/authStore';
import {
  LIBELLE_RAISON_VERSEMENT,
  estPret,
  libelleSortie,
  nomComplet,
  pastilleSortie,
  pastilleVersement,
  pretEnRetard,
  type Pastille,
} from '@/src/utils/libelles';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { calculerSolidariteVersee } from '@/src/utils/solidarite';
import { messageErreur } from '@/src/api/client';

interface Operation {
  id: string;
  date: string;
  titre: string;
  montant: number;
  sens: 'entree' | 'sortie';
  pastille: Pastille;
}

export default function AccueilMembre() {
  const router = useRouter();
  const id = useAuthStore((s) => s.session?.membre.id);
  const membre = useMembreConnecte();
  const solde = useSolde(id);
  const versements = useVersementsDuMembre(id);
  const sorties = useSortiesDuMembre(id);
  const prets = usePretsDuMembre(id);
  const exercice = useExerciceEnCours();
  const parametres = useParametres();

  const fiche = membre.data;
  // Solidarité réellement versée plutôt que la dette restante (EYENGA ZAMBO)
  const detteSolidarite = Number(fiche?.detteSolidarite ?? 0);
  const solidariteVersee = calculerSolidariteVersee({
    versements: versements.data,
    fiche,
    parametres: parametres.data,
  });
  // L'écran s'affiche tout de suite ; seules les zones de données attendent (TADONKENG Coretta)
  const chargementFiche = membre.isLoading;
  const chargementSolde = membre.isLoading && solde.isLoading;
  const chargementOperations = versements.isLoading || sorties.isLoading;
  const chargementSolidarite = chargementFiche || versements.isLoading || parametres.isLoading;

  const aConfirmer = (sorties.data ?? []).filter(
    (s) => s.statut === 'accepte_par_sg_accepte_par_tr' && !estPret(s.raison)
  );
  const enRetard = (prets.data ?? []).filter(pretEnRetard);

  const operations: Operation[] = [
    ...(versements.data ?? []).map((v) => ({
      id: `v-${v.id}`,
      date: v.dateVersement,
      titre: `Versement : ${LIBELLE_RAISON_VERSEMENT[v.raison] ?? v.raison}`,
      montant: v.montant,
      sens: 'entree' as const,
      pastille: pastilleVersement(v.statut),
    })),
    ...(sorties.data ?? []).map((s) => ({
      id: `s-${s.id}`,
      date: s.dateSortie,
      titre: libelleSortie(s.raison),
      montant: s.montant,
      sens: 'sortie' as const,
      pastille: pastilleSortie(s.statut, s.raison),
    })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);

  return (
    <Ecran
      titre={fiche ? `Bonjour, ${nomComplet(fiche).split(' ')[0]}` : 'Accueil'}
      sousTitre={exercice.data ? `Exercice ouvert depuis le ${formatDate(exercice.data.dateOuverture)}` : undefined}
      actualiser={[membre.refetch, solde.refetch, versements.refetch, sorties.refetch, prets.refetch, exercice.refetch, parametres.refetch]}
    >
      {membre.isError ? (
        <Encart
          ton="erreur"
          titre="Chargement impossible"
          texte={messageErreur(membre.error)}
          action={{ libelle: 'Réessayer', onPress: () => void membre.refetch() }}
        />
      ) : null}

      <Card style={styles.solde}>
        <Image source={require('@/assets/images/logo-blanc.png')} style={styles.filigrane} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
        <Text style={styles.soldeLibelle}>Mon solde</Text>
        {chargementSolde ? (
          <SkeletonLine width={190} height={34} style={{ backgroundColor: 'rgba(255,255,255,0.25)', marginVertical: 2 }} />
        ) : (
          <Text style={styles.soldeValeur}>{formatCurrency(solde.data?.soldeTotal ?? fiche?.epargne)}</Text>
        )}
        <Text style={styles.soldeAide}>
          Les intérêts viennent des emprunts des autres membres, partagés selon votre épargne.
        </Text>
        {/* Un seul raccourci : les autres actions sont déjà dans la barre d'onglets (KENNE DIHA) */}
        <TouchableOpacity
          style={styles.epargner}
          onPress={() => router.push({ pathname: '/(membre)/(onglets)/mes-versements', params: { vue: 'epargne' } })}
          accessibilityRole="button"
          accessibilityLabel="Épargner"
        >
          <Ionicons name="add-circle-outline" size={22} color={COLORS.primary} />
          <Text style={styles.epargnerTexte}>Épargner</Text>
        </TouchableOpacity>
      </Card>

      {exercice.isSuccess && !exercice.data ? (
        <Encart
          ton="attention"
          texte="Aucun exercice n'est ouvert : les versements et les demandes sont suspendus jusqu'à l'ouverture par le secrétaire général."
        />
      ) : null}

      {enRetard.map((p) => (
        <Encart
          key={p.id}
          ton="erreur"
          titre="Emprunt arrivé à échéance"
          texte={`Votre emprunt de ${formatCurrency(p.montant)} devait être remboursé le ${formatDate(p.dateEcheance)}. Reste : ${formatCurrency(p.montantARembourser)}. Une pénalité peut être appliquée.`}
          action={{ libelle: 'Rembourser', onPress: () => router.push('/(membre)/(onglets)/mes-emprunts') }}
        />
      ))}

      {aConfirmer.map((s) => (
        <Encart
          key={s.id}
          ton="succes"
          titre={`${libelleSortie(s.raison)} accordé`}
          texte={`${formatCurrency(s.montant)} vous ont été accordés. Confirmez la réception une fois l'argent reçu.`}
          action={{
            libelle: 'Confirmer la réception',
            onPress: () => router.push({ pathname: '/(membre)/(onglets)/mes-demandes', params: { vue: 'suivi' } }),
          }}
        />
      ))}

      {fiche && fiche.detteSolidarite > 0 ? (
        <Encart
          ton="attention"
          titre="Cotisation de solidarité"
          texte={`Il vous reste ${formatCurrency(fiche.detteSolidarite)} à verser pour cet exercice. Sans elle, les aides et les emprunts restent fermés.`}
          action={{
            libelle: 'Verser maintenant',
            onPress: () => router.push({ pathname: '/(membre)/(onglets)/mes-versements', params: { vue: 'solidarite' } }),
          }}
        />
      ) : null}

      <Grille>
        <Tuile libelle="Épargne" valeur={formatCurrency(fiche?.epargne)} icone="wallet-outline" chargement={chargementFiche} />
        <Tuile
          libelle="Intérêts reçus"
          valeur={formatCurrency(fiche?.interet)}
          icone="trending-up-outline"
          couleur={COLORS.success}
          chargement={chargementFiche}
        />
        <Tuile
          libelle="Reste à rembourser"
          valeur={formatCurrency(fiche?.dette)}
          icone="cash-outline"
          couleur={fiche && fiche.dette > 0 ? COLORS.warning : COLORS.primary}
          chargement={chargementFiche}
        />
        <Tuile
          libelle="Solidarité versée"
          valeur={formatCurrency(solidariteVersee)}
          icone="people-outline"
          couleur={detteSolidarite > 0 ? COLORS.warning : COLORS.success}
          aide={detteSolidarite > 0 ? `Reste dû : ${formatCurrency(detteSolidarite)}` : 'À jour'}
          chargement={chargementSolidarite}
          onPress={() =>
            router.push({ pathname: '/(membre)/(onglets)/mes-versements', params: { vue: 'solidarite' } })
          }
        />
      </Grille>

      <Section titre="Dernières opérations">
        {chargementOperations ? (
          <SkeletonGroupe type="lignes" nombre={3} />
        ) : operations.length === 0 ? (
          <Vide texte="Aucune opération pour le moment." />
        ) : (
          operations.map((o) => (
            <Ligne
              key={o.id}
              titre={o.titre}
              sousTitre={`${o.sens === 'entree' ? 'Entrée' : 'Sortie'} · ${formatDate(o.date)}`}
              montant={o.montant}
              pastille={o.pastille}
            />
          ))
        )}
      </Section>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  solde: { backgroundColor: COLORS.primary, gap: 8, padding: 20, borderRadius: 26, overflow: 'hidden' },
  filigrane: { position: 'absolute', right: -70, top: -64, width: 230, height: 230, opacity: 0.08 },
  soldeLibelle: { color: '#FFF1E3', fontSize: 13, fontWeight: '600' },
  soldeValeur: { color: COLORS.white, fontSize: 40, fontWeight: '800', letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
  soldeAide: { color: '#FFE4CC', fontSize: 13, lineHeight: 18 },
  epargner: {
    marginTop: 8,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
  },
  epargnerTexte: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
});
