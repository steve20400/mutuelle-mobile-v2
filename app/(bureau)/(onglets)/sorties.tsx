import React, { useState } from 'react';
import { Ecran, BoutonsDecision, Encart, EtatRequete, Ligne, Section, Segments, Vide } from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { Sortie } from '@/src/api/types';
import { useAction, useSortiesEnAttenteSg, useSortiesEnAttenteTr, useToutesSorties } from '@/src/hooks/useDonnees';
import { useIntitule } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { estPret, libelleSortie, nomComplet, pastilleSortie } from '@/src/utils/libelles';

type Vue = 'a-traiter' | 'historique';

/**
 * Argent qui sort (aides, retraits, emprunts) : le SG examine d'abord, le trésorier paie ensuite.
 * Le président et le commissaire aux comptes consultent l'historique.
 */
export default function Sorties() {
  const intitule = useIntitule();
  const estSg = intitule === 'SECRETAIRE_GENERAL';
  const estTr = intitule === 'TRESORIER';
  const traite = estSg || estTr;

  const attenteSg = useSortiesEnAttenteSg(estSg);
  const attenteTr = useSortiesEnAttenteTr(estTr);
  const aTraiter = estSg ? attenteSg : attenteTr;
  const [vue, setVue] = useState<Vue>(traite ? 'a-traiter' : 'historique');
  const historique = useToutesSorties(vue === 'historique');

  const accepter = useAction(
    (s: Sortie) => (estSg ? api.sorties.accepterSg(s.id) : api.sorties.accepterTr(s.id)),
    estSg ? 'Demande transmise au trésorier.' : 'Sortie payée et enregistrée.'
  );
  const refuser = useAction(
    (s: Sortie) => (estSg ? api.sorties.refuserSg(s.id) : api.sorties.refuserTr(s.id)),
    'Demande refusée.'
  );
  const occupe = accepter.isPending || refuser.isPending;

  const decider = async (s: Sortie, accord: boolean) => {
    const quoi = `${libelleSortie(s.raison)} de ${formatCurrency(s.montant)} pour ${nomComplet(s.membre)}`;
    const message = accord
      ? estSg
        ? `${quoi}. La demande passera au trésorier, qui remettra l'argent.`
        : `${quoi}. Confirmez que vous remettez cette somme : elle sortira de la caisse${estPret(s.raison) ? " d'épargne et l'emprunt démarrera" : ''}.`
      : `${quoi}. Le membre verra que sa demande est refusée.`;
    const ok = await confirmer({
      titre: accord ? (estSg ? 'Accepter la demande' : 'Payer la sortie') : 'Refuser la demande',
      message,
      confirmer: accord ? (estSg ? 'Accepter' : 'Payer') : 'Refuser',
      destructif: !accord,
    });
    if (ok) (accord ? accepter : refuser).mutate(s);
  };

  const enCours = (s: Sortie) => occupe && (accepter.variables?.id === s.id || refuser.variables?.id === s.id);

  return (
    <Ecran
      titre="Sorties"
      sousTitre={estSg ? 'Examiner les demandes des membres' : estTr ? "Remettre l'argent accordé" : 'Historique des sorties'}
      actualiser={[...(traite ? [aTraiter.refetch] : []), ...(vue === 'historique' ? [historique.refetch] : [])]}
    >
      {traite ? (
        <Segments<Vue>
          options={[
            { cle: 'a-traiter', libelle: estSg ? 'À examiner' : 'À payer', compte: aTraiter.data?.length },
            { cle: 'historique', libelle: 'Historique' },
          ]}
          valeur={vue}
          onChange={setVue}
        />
      ) : null}

      {traite && vue === 'a-traiter' ? (
        <Section titre={estSg ? 'Demandes à examiner' : 'Demandes accordées par le SG'}>
          <Encart
            texte={
              estSg
                ? "Vérifiez la situation du membre (épargne, dettes) avant d'accepter. Le back-end contrôle aussi l'éligibilité."
                : 'Payez seulement quand vous remettez réellement la somme au membre.'
            }
          />
          <EtatRequete nombre={3} requete={aTraiter}>
            {(aTraiter.data ?? []).length === 0 ? (
              <Vide texte="Aucune demande en attente." />
            ) : (
              (aTraiter.data ?? []).map((s) => (
                <Ligne
                  key={s.id}
                  titre={`${libelleSortie(s.raison)} · ${nomComplet(s.membre)}`}
                  sousTitre={`Demandé le ${formatDateTime(s.dateSortie)} · épargne ${formatCurrency(s.membre.epargne)} · dette ${formatCurrency(s.membre.dette)}`}
                  montant={s.montant}
                >
                  <BoutonsDecision
                    libelleAccepter={estSg ? 'Accepter' : 'Payer'}
                    onAccepter={() => decider(s, true)}
                    onRefuser={() => decider(s, false)}
                    enCours={enCours(s)}
                  />
                </Ligne>
              ))
            )}
          </EtatRequete>
        </Section>
      ) : (
        <Section titre="Historique des sorties">
          <EtatRequete nombre={5} requete={historique}>
            {(historique.data ?? []).length === 0 ? (
              <Vide texte="Aucune sortie." />
            ) : (
              [...(historique.data ?? [])]
                .sort((a, b) => (a.dateSortie < b.dateSortie ? 1 : -1))
                .map((s) => (
                  <Ligne
                    key={s.id}
                    titre={`${libelleSortie(s.raison)} · ${nomComplet(s.membre)}`}
                    sousTitre={formatDateTime(s.dateSortie)}
                    montant={s.montant}
                    pastille={pastilleSortie(s.statut, s.raison)}
                  />
                ))
            )}
          </EtatRequete>
        </Section>
      )}
    </Ecran>
  );
}
