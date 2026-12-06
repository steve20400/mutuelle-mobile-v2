import React, { useState } from 'react';
import { Ecran, BoutonsDecision, Encart, EtatRequete, Ligne, Section, Segments, Vide } from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { RaisonVersement, Versement } from '@/src/api/types';
import { useAction, useTousVersements, useVersementsEnAttente } from '@/src/hooks/useDonnees';
import { useIntitule } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { LIBELLE_RAISON_VERSEMENT, nomComplet, pastilleVersement } from '@/src/utils/libelles';

type Vue = 'a-valider' | 'historique';
type Filtre = 'toutes' | RaisonVersement;

/** Argent qui entre : le trésorier valide, le président et le commissaire consultent. */
export default function Versements() {
  const estTr = useIntitule() === 'TRESORIER';
  const enAttente = useVersementsEnAttente(estTr);
  const [vue, setVue] = useState<Vue>(estTr ? 'a-valider' : 'historique');
  const [filtre, setFiltre] = useState<Filtre>('toutes');
  const historique = useTousVersements(filtre === 'toutes' ? undefined : filtre);

  const accepter = useAction((v: Versement) => api.versements.accepter(v.id), (_r, v) => `Versement de ${formatCurrency(v.montant)} validé.`);
  const refuser = useAction((v: Versement) => api.versements.refuser(v.id), 'Versement refusé.');
  const occupe = accepter.isPending || refuser.isPending;

  const decider = async (v: Versement, accord: boolean) => {
    const qui = nomComplet(v.membre);
    const quoi = `${LIBELLE_RAISON_VERSEMENT[v.raison] ?? v.raison} de ${formatCurrency(v.montant)}`;
    const ok = await confirmer(
      accord
        ? {
            titre: 'Valider le versement',
            message: `${quoi} déclaré par ${qui}. Confirmez que vous avez bien reçu cette somme : elle sera ajoutée à la caisse.`,
            confirmer: "J'ai reçu la somme",
          }
        : {
            titre: 'Refuser le versement',
            message: `${quoi} déclaré par ${qui}. Le membre verra que sa déclaration a été refusée.`,
            confirmer: 'Refuser',
            destructif: true,
          }
    );
    if (ok) (accord ? accepter : refuser).mutate(v);
  };

  return (
    <Ecran
      titre="Versements"
      sousTitre={estTr ? 'Valider les sommes reçues' : 'Historique des entrées'}
      actualiser={[...(estTr ? [enAttente.refetch] : []), historique.refetch]}
    >
      {estTr ? (
        <Segments<Vue>
          options={[
            { cle: 'a-valider', libelle: 'À valider', compte: enAttente.data?.length },
            { cle: 'historique', libelle: 'Historique' },
          ]}
          valeur={vue}
          onChange={setVue}
        />
      ) : null}

      {estTr && vue === 'a-valider' ? (
        <Section titre="Déclarations en attente">
          <Encart texte="Validez seulement les sommes que vous avez réellement reçues. Les plus anciennes sont en bas." />
          <EtatRequete nombre={3} requete={enAttente}>
            {(enAttente.data ?? []).length === 0 ? (
              <Vide texte="Aucun versement à valider. Tout est à jour." />
            ) : (
              (enAttente.data ?? []).map((v) => (
                <Ligne
                  key={v.id}
                  titre={`${LIBELLE_RAISON_VERSEMENT[v.raison] ?? v.raison} · ${nomComplet(v.membre)}`}
                  sousTitre={`Déclaré le ${formatDateTime(v.dateVersement)}`}
                  montant={v.montant}
                >
                  <BoutonsDecision
                    libelleAccepter="Valider"
                    onAccepter={() => decider(v, true)}
                    onRefuser={() => decider(v, false)}
                    enCours={occupe && (accepter.variables?.id === v.id || refuser.variables?.id === v.id)}
                  />
                </Ligne>
              ))
            )}
          </EtatRequete>
        </Section>
      ) : (
        <Section titre="Historique des versements">
          <Segments<Filtre>
            options={[
              { cle: 'toutes', libelle: 'Tous' },
              { cle: 'epargne', libelle: 'Épargne' },
              { cle: 'solidarite', libelle: 'Solidarité' },
              { cle: 'inscription', libelle: 'Inscription' },
            ]}
            valeur={filtre}
            onChange={setFiltre}
          />
          <EtatRequete nombre={5} requete={historique}>
            {(historique.data ?? []).length === 0 ? (
              <Vide texte="Aucun versement." />
            ) : (
              (historique.data ?? []).map((v) => (
                <Ligne
                  key={v.id}
                  titre={`${LIBELLE_RAISON_VERSEMENT[v.raison] ?? v.raison} · ${nomComplet(v.membre)}`}
                  sousTitre={formatDateTime(v.dateVersement)}
                  montant={v.montant}
                  pastille={pastilleVersement(v.statut)}
                />
              ))
            )}
          </EtatRequete>
        </Section>
      )}
    </Ecran>
  );
}
