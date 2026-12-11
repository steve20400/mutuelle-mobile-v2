import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input } from '@/src/components/ui';
import { ChampMontant, Ecran, Encart, EtatRequete, LigneInfo, Section, Segments, Vide } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { estApiError } from '@/src/api/client';
import type { ExerciceCreation, ParametresAide, ParametresGeneraux } from '@/src/api/types';
import { COLORS } from '@/src/constants';
import { useAction, useAides, useExerciceEnCours, useExercices, useParametres } from '@/src/hooks/useDonnees';
import { useIntitule } from '@/src/store/authStore';
import { useToast } from '@/src/store/toastStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { lireMontant } from '@/src/utils/libelles';
import { ROUTES } from '@/src/navigation/routes';

type Vue = 'exercice' | 'parametres' | 'aides';

/** Réservé au secrétaire général : exercices, règles de la mutuelle et types d'aide. */
export default function Gestion() {
  const intitule = useIntitule();
  const [vue, setVue] = useState<Vue>('exercice');
  if (intitule !== 'SECRETAIRE_GENERAL') return <Redirect href={ROUTES.bureau.tableauDeBord} />;

  return (
    <Ecran titre="Gestion" sousTitre="Exercices, règles et aides">
      <Segments<Vue>
        options={[
          { cle: 'exercice', libelle: 'Exercice' },
          { cle: 'parametres', libelle: 'Règles' },
          { cle: 'aides', libelle: 'Aides' },
        ]}
        valeur={vue}
        onChange={setVue}
      />
      {vue === 'exercice' ? <Exercice /> : null}
      {vue === 'parametres' ? <Parametres /> : null}
      {vue === 'aides' ? <Aides /> : null}
    </Ecran>
  );
}

// ─── Exercice ────────────────────────────────────────────────────────────────
function Exercice() {
  const enCours = useExerciceEnCours();
  const historique = useExercices();
  const [resultat, setResultat] = useState<ExerciceCreation | null>(null);
  const ouvrir = useAction((forcer: boolean) => api.exercices.ouvrir(forcer), 'Exercice ouvert.');
  const cloturer = useAction(() => api.exercices.cloturer(), 'Exercice clôturé.');

  const surOuverture = async () => {
    const ok = await confirmer({
      titre: 'Ouvrir un nouvel exercice',
      message:
        "Le renflouement est réparti entre les membres actifs : chacun reçoit une part d'inscription et une part de solidarité à payer.",
      confirmer: 'Ouvrir',
    });
    if (!ok) return;
    ouvrir.mutate(false, {
      onSuccess: setResultat,
      onError: async (erreur) => {
        if (!estApiError(erreur) || !erreur.message.includes('non rembours')) return;
        const forcer = await confirmer({
          titre: 'Emprunts non remboursés',
          message: `${erreur.message}\n\nOuvrir quand même ? Les emprunts en cours seront reportés sur le nouvel exercice.`,
          confirmer: 'Ouvrir quand même',
          destructif: true,
        });
        if (forcer) ouvrir.mutate(true, { onSuccess: setResultat });
      },
    });
  };

  const surCloture = async () => {
    const ok = await confirmer({
      titre: "Clôturer l'exercice",
      message: 'Plus aucun versement ni demande ne sera possible avant l’ouverture du prochain exercice.',
      confirmer: 'Clôturer',
      destructif: true,
    });
    if (ok) cloturer.mutate(undefined, { onSuccess: () => setResultat(null) });
  };

  return (
    <>
      <Section titre="Exercice en cours">
        <EtatRequete nombre={1} requete={enCours}>
          {enCours.data ? (
            <Card style={{ gap: 0 }}>
              <LigneInfo libelle="Ouvert le" valeur={formatDate(enCours.data.dateOuverture)} />
              <LigneInfo
                libelle="Part d'inscription par membre"
                valeur={enCours.data.partInscription != null ? formatCurrency(enCours.data.partInscription) : '-'}
              />
              <LigneInfo
                libelle="Part de solidarité par membre"
                valeur={enCours.data.partSolidarite != null ? formatCurrency(enCours.data.partSolidarite) : '-'}
              />
            </Card>
          ) : (
            <Encart ton="attention" texte="Aucun exercice n'est ouvert. Les opérations des membres sont bloquées." />
          )}
        </EtatRequete>
        {resultat ? (
          <Encart
            ton="succes"
            titre="Renflouement réparti"
            texte={`${resultat.nbMembresActifs} membres actifs · inscription ${formatCurrency(resultat.partInscription)} chacun · solidarité ${formatCurrency(resultat.partSolidarite)} chacun.`}
          />
        ) : null}
        {enCours.data ? (
          <Button label="Clôturer l'exercice" variant="danger" onPress={surCloture} isLoading={cloturer.isPending} />
        ) : enCours.isSuccess ? (
          <Button label="Ouvrir un exercice" onPress={surOuverture} isLoading={ouvrir.isPending} />
        ) : null}
      </Section>

      <Section titre="Exercices précédents">
        <EtatRequete nombre={2} requete={historique}>
          {(historique.data ?? []).length === 0 ? (
            <Vide texte="Aucun exercice." />
          ) : (
            [...(historique.data ?? [])]
              .sort((a, b) => (a.dateOuverture < b.dateOuverture ? 1 : -1))
              .map((e) => (
                <Card key={e.id} style={{ gap: 0 }}>
                  <LigneInfo libelle="Ouvert le" valeur={formatDate(e.dateOuverture)} />
                  <LigneInfo libelle="Fermé le" valeur={e.dateFermeture ? formatDate(e.dateFermeture) : 'En cours'} />
                </Card>
              ))
          )}
        </EtatRequete>
      </Section>
    </>
  );
}

// ─── Règles de la mutuelle ───────────────────────────────────────────────────
type CleNumerique = Exclude<keyof ParametresGeneraux, 'id'>;

const CHAMPS: { cle: CleNumerique; libelle: string; aide?: string; pourcentage?: boolean }[] = [
  { cle: 'montantInscription', libelle: "Droit d'inscription (FCFA)" },
  { cle: 'montantSolidarite', libelle: 'Cotisation de solidarité de référence (FCFA)' },
  { cle: 'tauxInteretEmprunts', libelle: 'Taux d’intérêt des emprunts (%)', pourcentage: true, aide: 'Retenu à l’octroi et partagé entre épargnants.' },
  { cle: 'facteurEmprunt', libelle: "Facteur d'emprunt", aide: 'Plafond d’un emprunt = épargne × facteur.' },
  { cle: 'dureeMaximaleEmprunt', libelle: "Durée d'un emprunt (mois)" },
  { cle: 'montantPenaliteRetard', libelle: 'Pénalité de retard (FCFA)' },
  { cle: 'mensualiteRenflouement', libelle: 'Mensualité de renflouement (FCFA)' },
  { cle: 'nbMoisRenflouement', libelle: 'Nombre de mois de renflouement' },
  { cle: 'complementRenflouement', libelle: 'Complément de renflouement (FCFA)' },
  { cle: 'forfaitRenflouement', libelle: 'Forfait de renflouement (FCFA)' },
];

function Parametres() {
  const parametres = useParametres();
  const [saisies, setSaisies] = useState<Partial<Record<CleNumerique, string>>>({});
  const [erreur, setErreur] = useState<string>();
  const enregistrer = useAction((p: ParametresGeneraux) => api.parametres.modifier(p), 'Règles enregistrées.');

  useEffect(() => {
    const p = parametres.data;
    if (!p) return;
    const initiales: Partial<Record<CleNumerique, string>> = {};
    for (const c of CHAMPS) {
      const valeur = Number(p[c.cle] ?? 0);
      initiales[c.cle] = c.pourcentage ? String(Math.round(valeur * 10000) / 100) : String(valeur);
    }
    setSaisies(initiales);
  }, [parametres.data]);

  const surEnregistrement = async () => {
    if (!parametres.data) return;
    const modifies: ParametresGeneraux = { ...parametres.data };
    for (const c of CHAMPS) {
      const valeur = Number((saisies[c.cle] ?? '').replace(',', '.').replace(/\s/g, ''));
      if (!Number.isFinite(valeur) || valeur < 0) {
        setErreur(`Valeur invalide pour « ${c.libelle} ».`);
        return;
      }
      (modifies as unknown as Record<string, number>)[c.cle] = c.pourcentage ? valeur / 100 : valeur;
    }
    setErreur(undefined);
    const ok = await confirmer({
      titre: 'Enregistrer les règles',
      message: 'Les nouvelles règles s’appliquent aux prochaines opérations de tous les membres.',
      confirmer: 'Enregistrer',
    });
    if (ok) enregistrer.mutate(modifies);
  };

  const p = parametres.data;
  return (
    <EtatRequete nombre={4} requete={parametres}>
      <Section titre="Caisses (lecture seule)">
        <Card style={{ gap: 0 }}>
          <LigneInfo libelle="Inscriptions" valeur={formatCurrency(p?.caisseInscriptions)} />
          <LigneInfo libelle="Solidarités" valeur={formatCurrency(p?.caisseSolidarites)} />
          <LigneInfo libelle="Épargnes" valeur={formatCurrency(p?.caisseEpargnes)} />
        </Card>
      </Section>
      <Section titre="Règles">
        {CHAMPS.map((c) => (
          <Input
            key={c.cle}
            label={c.libelle}
            hint={c.aide}
            keyboardType="decimal-pad"
            value={saisies[c.cle] ?? ''}
            onChangeText={(t) => setSaisies((s) => ({ ...s, [c.cle]: t }))}
          />
        ))}
        {erreur ? <Encart ton="erreur" texte={erreur} /> : null}
        <Button label="Enregistrer les règles" onPress={surEnregistrement} isLoading={enregistrer.isPending} />
      </Section>
    </EtatRequete>
  );
}

// ─── Types d'aide ────────────────────────────────────────────────────────────
function Aides() {
  const aides = useAides();
  const toast = useToast();
  const [type, setType] = useState('');
  const [montant, setMontant] = useState('');
  const creer = useAction(
    ({ t, m }: { t: string; m: number }) => api.aides.creer(t, m),
    "Type d'aide ajouté."
  );
  const supprimer = useAction((a: ParametresAide) => api.aides.supprimer(a.id), "Type d'aide supprimé.");

  const ajouter = () => {
    const m = lireMontant(montant);
    if (!type.trim()) return toast.error("Donnez un nom à l'aide (ex. décès, naissance, mariage).");
    if (!Number.isFinite(m) || m <= 0) return toast.error('Saisissez un montant supérieur à 0.');
    creer.mutate(
      { t: type.trim().toLowerCase(), m },
      {
        onSuccess: () => {
          setType('');
          setMontant('');
        },
      }
    );
  };

  const surSuppression = async (a: ParametresAide) => {
    const ok = await confirmer({
      titre: "Supprimer ce type d'aide",
      message: `« ${a.typeAide} » ne pourra plus être demandée par les membres.`,
      confirmer: 'Supprimer',
      destructif: true,
    });
    if (ok) supprimer.mutate(a);
  };

  return (
    <>
      <Section titre="Aides proposées aux membres">
        <EtatRequete nombre={3} requete={aides}>
          {(aides.data ?? []).length === 0 ? (
            <Vide texte="Aucun type d'aide défini." />
          ) : (
            (aides.data ?? []).map((a) => (
              <View key={a.id} style={styles.aide}>
                <Text style={styles.aideNom}>{a.typeAide}</Text>
                <Text style={styles.aideMontant}>{formatCurrency(a.montant)}</Text>
                <TouchableOpacity
                  onPress={() => surSuppression(a)}
                  accessibilityRole="button"
                  accessibilityLabel={`Supprimer l'aide ${a.typeAide}`}
                >
                  <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </EtatRequete>
      </Section>
      <Section titre="Ajouter un type d'aide">
        <Input label="Événement" placeholder="décès, naissance, mariage…" value={type} onChangeText={setType} />
        <ChampMontant label="Montant versé au membre" valeur={montant} onChange={setMontant} />
        <Button label="Ajouter" onPress={ajouter} isLoading={creer.isPending} />
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  aide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  aideNom: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.gray[800], textTransform: 'capitalize' },
  aideMontant: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
});
