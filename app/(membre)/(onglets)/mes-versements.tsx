import React, { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Button } from '@/src/components/ui';
import { ChampMontant, Ecran, Encart, EtatRequete, Ligne, Section, Segments, Vide } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { useAction, useExerciceEnCours, useMembreConnecte, useVersementsDuMembre } from '@/src/hooks/useDonnees';
import { useAuthStore } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { LIBELLE_RAISON_VERSEMENT, lireMontant, pastilleVersement } from '@/src/utils/libelles';

type Vue = 'epargne' | 'solidarite';

export default function MesVersements() {
  const { vue: vueDemandee } = useLocalSearchParams<{ vue?: string }>();
  const id = useAuthStore((s) => s.session?.membre.id);
  const membre = useMembreConnecte();
  const versements = useVersementsDuMembre(id);
  const exercice = useExerciceEnCours();
  const [vue, setVue] = useState<Vue>('epargne');
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<string>();

  useEffect(() => {
    if (vueDemandee === 'solidarite' || vueDemandee === 'epargne') setVue(vueDemandee);
  }, [vueDemandee]);

  const verser = useAction(
    ({ type, montant }: { type: Vue; montant: number }) =>
      type === 'epargne' ? api.versements.epargne(id!, montant) : api.versements.solidarite(id!, montant),
    (_r, v) =>
      `Versement de ${formatCurrency(v.montant)} déclaré. Il comptera dès sa validation par le trésorier.`
  );

  const fiche = membre.data;
  const detteSolidarite = Number(fiche?.detteSolidarite ?? 0);
  const enAttente = (versements.data ?? []).filter((v) => v.statut === 'en_attente');
  const solidariteEnAttente = enAttente.find((v) => v.raison === 'solidarite');
  const solidaritePayee = !!fiche && (fiche.solidaritePayee || detteSolidarite <= 0);
  const exerciceFerme = exercice.isSuccess && !exercice.data;

  const changerVue = (nouvelle: Vue) => {
    setVue(nouvelle);
    setSaisie('');
    setErreur(undefined);
  };

  const declarer = async () => {
    if (vue === 'solidarite' && solidaritePayee) return;
    if (vue === 'solidarite' && solidariteEnAttente) {
      setErreur('Une déclaration de solidarité attend déjà la validation du trésorier.');
      return;
    }
    const montant = lireMontant(saisie);
    if (!Number.isFinite(montant) || montant <= 0) {
      setErreur('Saisissez un montant supérieur à 0.');
      return;
    }
    if (vue === 'solidarite' && montant > detteSolidarite) {
      setErreur(`Le montant dépasse ce qui reste dû (${formatCurrency(detteSolidarite)}).`);
      return;
    }
    setErreur(undefined);
    const ok = await confirmer({
      titre: vue === 'epargne' ? 'Déclarer un versement d’épargne' : 'Déclarer une cotisation de solidarité',
      message: `Vous déclarez avoir remis ${formatCurrency(montant)} au trésorier. Il validera à réception.`,
    });
    if (!ok) return;
    verser.mutate({ type: vue, montant }, { onSuccess: () => setSaisie('') });
  };

  return (
    <Ecran
      titre="Mes versements"
      sousTitre="Épargne et cotisation de solidarité"
      actualiser={[membre.refetch, versements.refetch, exercice.refetch]}
    >
      <Segments<Vue>
        options={[
          { cle: 'epargne', libelle: 'Épargne' },
          { cle: 'solidarite', libelle: 'Solidarité' },
        ]}
        valeur={vue}
        onChange={changerVue}
      />

      {exerciceFerme ? (
        <Encart ton="attention" texte="Aucun exercice n'est ouvert : les versements reprendront à l'ouverture du prochain exercice." />
      ) : null}

      <EtatRequete requete={membre}>
        {vue === 'epargne' ? (
          <Section titre="Verser sur mon épargne">
            <Encart texte="Remettez l'argent au trésorier, puis déclarez le montant ici. Votre épargne augmente dès qu'il valide. Elle fixe aussi votre capacité d'emprunt." />
            <ChampMontant label="Montant versé" valeur={saisie} onChange={setSaisie} erreur={erreur} />
            <Button label="Déclarer le versement" onPress={declarer} isLoading={verser.isPending} disabled={exerciceFerme} />
          </Section>
        ) : (
          <Section titre="Payer ma cotisation de solidarité">
            {solidaritePayee ? (
              <Encart
                ton="succes"
                titre="Solidarité totalement versée"
                texte="Vous avez réglé toute la cotisation de solidarité pour cet exercice. Aucun autre versement n'est nécessaire."
              />
            ) : solidariteEnAttente ? (
              <Encart
                ton="attention"
                titre="Paiement en attente de validation"
                texte={`Vous avez déclaré ${formatCurrency(solidariteEnAttente.montant)} le ${formatDateTime(solidariteEnAttente.dateVersement)}. La zone reste bloquée jusqu'à la validation du trésorier.`}
              />
            ) : (
              <Encart
                ton="attention"
                texte={`Reste à payer : ${formatCurrency(detteSolidarite)}. Vous pouvez payer en plusieurs fois.`}
              />
            )}

            <ChampMontant
              label="Montant versé"
              valeur={solidaritePayee ? '0' : saisie}
              onChange={setSaisie}
              erreur={erreur}
              aide={
                solidaritePayee
                  ? 'Cotisation totalement versée'
                  : solidariteEnAttente
                  ? 'En attente de validation du trésorier'
                  : 'Montant que vous avez remis au trésorier'
              }
              desactive={solidaritePayee || !!solidariteEnAttente || exerciceFerme}
              placeholder={solidaritePayee ? 'Solidarité déjà versée' : undefined}
            />

            {solidaritePayee ? null : (
              <>
                {!solidariteEnAttente ? (
                  <Button
                    label={`Tout payer (${formatCurrency(detteSolidarite)})`}
                    variant="secondary"
                    size="sm"
                    onPress={() => setSaisie(String(detteSolidarite))}
                    disabled={exerciceFerme}
                  />
                ) : null}
                <Button
                  label="Déclarer le versement"
                  onPress={declarer}
                  isLoading={verser.isPending}
                  disabled={exerciceFerme || !!solidariteEnAttente}
                />
              </>
            )}
          </Section>
        )}
      </EtatRequete>

      <Section titre={enAttente.length > 0 ? `Historique (${enAttente.length} en attente)` : 'Historique'}>
        <EtatRequete requete={versements}>
          {(versements.data ?? []).length === 0 ? (
            <Vide texte="Aucun versement pour le moment." />
          ) : (
            (versements.data ?? []).map((v) => (
              <Ligne
                key={v.id}
                titre={LIBELLE_RAISON_VERSEMENT[v.raison] ?? v.raison}
                sousTitre={formatDateTime(v.dateVersement)}
                montant={v.montant}
                pastille={pastilleVersement(v.statut)}
              />
            ))
          )}
        </EtatRequete>
      </Section>
    </Ecran>
  );
}
