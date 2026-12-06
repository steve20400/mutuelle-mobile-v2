import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/src/components/ui';
import {
  ChampMontant,
  Ecran,
  Encart,
  EtatRequete,
  Ligne,
  Section,
  Segments,
  Vide,
  type RequeteAffichable,
} from '@/src/components/kit';
import type { Sortie } from '@/src/api/types';
import { api } from '@/src/api/services';
import { COLORS } from '@/src/constants';
import {
  useAction,
  useAides,
  useEligibiliteAide,
  useMembreConnecte,
  useParametres,
  useSortiesDuMembre,
} from '@/src/hooks/useDonnees';
import { useAuthStore } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { estPret, libelleSortie, lireMontant, pastilleSortie } from '@/src/utils/libelles';

type Vue = 'aide' | 'retrait' | 'suivi';

export default function MesDemandes() {
  const { vue: vueDemandee } = useLocalSearchParams<{ vue?: string }>();
  const id = useAuthStore((s) => s.session?.membre.id);
  const membre = useMembreConnecte();
  const sorties = useSortiesDuMembre(id);
  const [vue, setVue] = useState<Vue>('aide');

  useEffect(() => {
    if (vueDemandee === 'aide' || vueDemandee === 'retrait' || vueDemandee === 'suivi') setVue(vueDemandee);
  }, [vueDemandee]);

  const mesSorties = (sorties.data ?? []).filter((s) => !estPret(s.raison));
  const aConfirmer = mesSorties.filter((s) => s.statut === 'accepte_par_sg_accepte_par_tr').length;

  return (
    <Ecran
      titre="Aides et retraits"
      sousTitre="Solidarité entre membres et retrait d'épargne"
      actualiser={[membre.refetch, sorties.refetch]}
    >
      <Segments<Vue>
        options={[
          { cle: 'aide', libelle: 'Aide' },
          { cle: 'retrait', libelle: 'Retrait' },
          { cle: 'suivi', libelle: 'Suivi', compte: aConfirmer },
        ]}
        valeur={vue}
        onChange={setVue}
      />
      {vue === 'aide' ? <DemandeAide membreId={id} /> : null}
      {vue === 'retrait' ? <DemandeRetrait membreId={id} epargne={Number(membre.data?.epargne ?? 0)} /> : null}
      {vue === 'suivi' ? <Suivi requete={sorties} sorties={mesSorties} /> : null}
    </Ecran>
  );
}

function DemandeAide({ membreId }: { membreId?: string }) {
  const eligibilite = useEligibiliteAide(membreId);
  const aides = useAides();
  const [choix, setChoix] = useState<string | null>(null);
  const demander = useAction(
    (typeAide: string) => api.sorties.demanderAide(membreId!, typeAide),
    "Demande d'aide envoyée au secrétaire général."
  );

  const aide = (aides.data ?? []).find((a) => a.typeAide === choix);

  const envoyer = async () => {
    if (!aide) return;
    const ok = await confirmer({
      titre: "Demander une aide",
      message: `Aide « ${aide.typeAide} » de ${formatCurrency(aide.montant)}. Le secrétaire général puis le trésorier examineront la demande.`,
      confirmer: 'Envoyer la demande',
    });
    if (ok) demander.mutate(aide.typeAide, { onSuccess: () => setChoix(null) });
  };

  return (
    <EtatRequete nombre={1} requete={eligibilite}>
      {eligibilite.data && !eligibilite.data.eligible ? (
        <Encart ton="attention" titre="Aide indisponible pour le moment" texte={eligibilite.data.message} />
      ) : (
        <Section titre="Quel événement vous concerne ?">
          <Encart texte="Le montant de chaque aide est fixé par le bureau et versé depuis la caisse de solidarité." />
          <EtatRequete nombre={3} requete={aides}>
            {(aides.data ?? []).length === 0 ? (
              <Vide texte="Aucun type d'aide n'est encore défini par le bureau." />
            ) : (
              (aides.data ?? []).map((a) => {
                const choisi = a.typeAide === choix;
                return (
                  <TouchableOpacity
                    key={a.id}
                    style={[styles.option, choisi && styles.optionChoisie]}
                    onPress={() => setChoix(choisi ? null : a.typeAide)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: choisi }}
                  >
                    <Ionicons
                      name={choisi ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={choisi ? COLORS.primary : COLORS.gray[400]}
                    />
                    <Text style={styles.optionTexte}>{a.typeAide}</Text>
                    <Text style={styles.optionMontant}>{formatCurrency(a.montant)}</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </EtatRequete>
          <Button label="Envoyer la demande" onPress={envoyer} disabled={!aide} isLoading={demander.isPending} />
        </Section>
      )}
    </EtatRequete>
  );
}

function DemandeRetrait({ membreId, epargne }: { membreId?: string; epargne: number }) {
  const parametres = useParametres();
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<string>();
  const demander = useAction(
    (montant: number) => api.sorties.demanderRetrait(membreId!, montant),
    'Demande de retrait envoyée au secrétaire général.'
  );
  const facteur = parametres.data?.facteurEmprunt;

  const envoyer = async () => {
    const montant = lireMontant(saisie);
    if (!Number.isFinite(montant) || montant <= 0) {
      setErreur('Saisissez un montant supérieur à 0.');
      return;
    }
    if (montant > epargne) {
      setErreur(`Votre épargne disponible est de ${formatCurrency(epargne)}.`);
      return;
    }
    setErreur(undefined);
    const ok = await confirmer({
      titre: 'Demander un retrait',
      message: `Retrait de ${formatCurrency(montant)} sur votre épargne. Il sera examiné par le secrétaire général puis payé par le trésorier.`,
      confirmer: 'Envoyer la demande',
    });
    if (ok) demander.mutate(montant, { onSuccess: () => setSaisie('') });
  };

  return (
    <Section titre="Retirer de mon épargne">
      <Encart
        ton="info"
        texte={`Épargne disponible : ${formatCurrency(epargne)}.${facteur ? ` Retirer réduit aussi votre capacité d'emprunt (épargne × ${facteur}).` : ''}`}
      />
      <ChampMontant label="Montant à retirer" valeur={saisie} onChange={setSaisie} erreur={erreur} />
      <Button label="Envoyer la demande" onPress={envoyer} isLoading={demander.isPending} disabled={epargne <= 0} />
    </Section>
  );
}

function Suivi({
  requete,
  sorties,
}: {
  requete: RequeteAffichable;
  sorties: Sortie[];
}) {
  const confirmerReception = useAction(
    (id: string) => api.sorties.confirmerReception(id),
    'Réception confirmée. Merci !'
  );

  const surConfirmation = async (id: string, montant: number) => {
    const ok = await confirmer({
      titre: 'Confirmer la réception',
      message: `Confirmez-vous avoir reçu ${formatCurrency(montant)} ?`,
    });
    if (ok) confirmerReception.mutate(id);
  };

  return (
    <Section titre="Mes demandes">
      <EtatRequete nombre={3} requete={requete}>
        {sorties.length === 0 ? (
          <Vide texte="Aucune demande d'aide ou de retrait." />
        ) : (
          sorties.map((s) => (
            <Ligne
              key={s.id}
              titre={libelleSortie(s.raison)}
              sousTitre={formatDate(s.dateSortie)}
              montant={s.montant}
              pastille={pastilleSortie(s.statut, s.raison)}
            >
              {s.statut === 'accepte_par_sg_accepte_par_tr' ? (
                <View style={{ marginTop: 4 }}>
                  <Button
                    label="J'ai reçu l'argent"
                    size="sm"
                    onPress={() => surConfirmation(s.id, s.montant)}
                    isLoading={confirmerReception.isPending && confirmerReception.variables === s.id}
                  />
                </View>
              ) : null}
            </Ligne>
          ))
        )}
      </EtatRequete>
    </Section>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    backgroundColor: COLORS.white,
  },
  optionChoisie: { borderColor: COLORS.primary, backgroundColor: '#EEF2F8' },
  optionTexte: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.gray[800], textTransform: 'capitalize' },
  optionMontant: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
});
