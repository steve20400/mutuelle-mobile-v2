import React, { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/src/components/ui';
import { BoutonsDecision, Ecran, Encart, EtatRequete, Ligne, Section, Segments, Vide } from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { Pret, Remboursement } from '@/src/api/types';
import { useAction, useParametres, useRemboursementsEnAttente, useTousPrets } from '@/src/hooks/useDonnees';
import { useIntitule } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDate, formatDateTime } from '@/src/utils/format';
import { nomComplet, pastillePret, pretEnRetard } from '@/src/utils/libelles';

type Vue = 'remboursements' | 'en-cours' | 'retard' | 'rembourses';

export default function Emprunts() {
  const intitule = useIntitule();
  const estSg = intitule === 'SECRETAIRE_GENERAL';
  const estTr = intitule === 'TRESORIER';
  const peutVerifier = estSg || intitule === 'PRESIDENT';

  const prets = useTousPrets();
  const parametres = useParametres();
  const remboursements = useRemboursementsEnAttente(estTr);
  const [vue, setVue] = useState<Vue>(estTr ? 'remboursements' : 'en-cours');

  const valider = useAction((r: Remboursement) => api.remboursements.valider(r.id), 'Remboursement validé.');
  const refuser = useAction((r: Remboursement) => api.remboursements.refuser(r.id), 'Remboursement refusé.');
  const penalite = useAction((p: Pret) => api.prets.appliquerPenalite(p.id), 'Pénalité appliquée.');
  const verification = useAction(() => api.prets.verifierEcheances(), 'Échéances vérifiées.');

  const liste = prets.data ?? [];
  const enCours = liste.filter((p) => p.statut !== 'rembourse' && !pretEnRetard(p));
  const enRetard = liste.filter(pretEnRetard);
  const rembourses = liste.filter((p) => p.statut === 'rembourse');
  const affiches = vue === 'retard' ? enRetard : vue === 'rembourses' ? rembourses : enCours;
  const montantPenalite = Number(parametres.data?.montantPenaliteRetard ?? 0);
  // Même calcul que le serveur : forfait + reste dû × taux d'intérêt des emprunts
  const tauxPenalite = Number(parametres.data?.tauxInteretEmprunts ?? 0);

  const deciderRemboursement = async (r: Remboursement, accord: boolean) => {
    const quoi = `${formatCurrency(r.montant)} de ${nomComplet(r.pret.membre)}`;
    const ok = await confirmer(
      accord
        ? { titre: 'Valider le remboursement', message: `${quoi}. Confirmez avoir reçu la somme.`, confirmer: "J'ai reçu la somme" }
        : { titre: 'Refuser le remboursement', message: `${quoi}. Le membre verra le refus.`, confirmer: 'Refuser', destructif: true }
    );
    if (ok) (accord ? valider : refuser).mutate(r);
  };

  const appliquerPenalite = async (p: Pret) => {
    const ok = await confirmer({
      titre: 'Appliquer une pénalité de retard',
      message:
        `${nomComplet(p.membre)} · reste ${formatCurrency(p.montantARembourser)}.\n` +
        `Forfait de retard : ${formatCurrency(montantPenalite)}\n` +
        `Intérêt sur le reste (${(tauxPenalite * 100).toLocaleString('fr-FR')} % de ${formatCurrency(p.montantARembourser)}) : ${formatCurrency(Math.round(Number(p.montantARembourser) * tauxPenalite))}\n` +
        `Total ajouté à la dette : ${formatCurrency(montantPenalite + Math.round(Number(p.montantARembourser) * tauxPenalite))}\n` +
        'Attention : chaque confirmation ajoute une nouvelle pénalité.',
      confirmer: 'Appliquer',
      destructif: true,
    });
    if (ok) penalite.mutate(p);
  };

  return (
    <Ecran
      titre="Emprunts"
      sousTitre={estTr ? 'Remboursements et suivi des emprunts' : 'Suivi des emprunts'}
      actualiser={[prets.refetch, parametres.refetch, ...(estTr ? [remboursements.refetch] : [])]}
    >
      <Segments<Vue>
        options={[
          ...(estTr ? [{ cle: 'remboursements' as const, libelle: 'À valider', compte: remboursements.data?.length }] : []),
          { cle: 'en-cours', libelle: 'En cours', compte: estTr ? undefined : enCours.length },
          { cle: 'retard', libelle: 'En retard', compte: enRetard.length },
          { cle: 'rembourses', libelle: 'Remboursés' },
        ]}
        valeur={vue}
        onChange={setVue}
      />

      {peutVerifier && vue !== 'remboursements' ? (
        <View style={{ gap: 8 }}>
          <Encart texte="Le contrôle automatique des échéances tourne à minuit, mais pas quand le serveur gratuit dort. Lancez-le à la main en cas de doute." />
          <Button
            label="Vérifier les échéances maintenant"
            variant="secondary"
            size="sm"
            onPress={() => verification.mutate(undefined)}
            isLoading={verification.isPending}
          />
        </View>
      ) : null}

      {vue === 'remboursements' ? (
        <Section titre="Remboursements déclarés">
          <EtatRequete nombre={3} requete={remboursements}>
            {(remboursements.data ?? []).length === 0 ? (
              <Vide texte="Aucun remboursement à valider." />
            ) : (
              (remboursements.data ?? []).map((r) => (
                <Ligne
                  key={r.id}
                  titre={nomComplet(r.pret.membre)}
                  sousTitre={`Déclaré le ${formatDateTime(r.dateRemboursement)} · reste ${formatCurrency(r.pret.montantARembourser)}`}
                  montant={r.montant}
                >
                  <BoutonsDecision
                    libelleAccepter="Valider"
                    onAccepter={() => deciderRemboursement(r, true)}
                    onRefuser={() => deciderRemboursement(r, false)}
                    enCours={(valider.isPending && valider.variables?.id === r.id) || (refuser.isPending && refuser.variables?.id === r.id)}
                  />
                </Ligne>
              ))
            )}
          </EtatRequete>
        </Section>
      ) : (
        <Section titre={`${affiches.length} emprunt${affiches.length > 1 ? 's' : ''}`}>
          <EtatRequete nombre={4} requete={prets}>
            {affiches.length === 0 ? (
              <Vide texte={vue === 'retard' ? 'Aucun emprunt en retard.' : 'Aucun emprunt dans cette liste.'} />
            ) : (
              affiches.map((p) => (
                <Ligne
                  key={p.id}
                  titre={`${nomComplet(p.membre)} · ${formatCurrency(p.montant)}`}
                  sousTitre={`Accordé le ${formatDate(p.datePret)} · échéance ${formatDate(p.dateEcheance)} · reste ${formatCurrency(p.montantARembourser)}`}
                  pastille={pastillePret(p)}
                >
                  {estSg && vue === 'retard' ? (
                    <Button
                      label="Appliquer la pénalité de retard"
                      variant="danger"
                      size="sm"
                      onPress={() => appliquerPenalite(p)}
                      isLoading={penalite.isPending && penalite.variables?.id === p.id}
                    />
                  ) : null}
                </Ligne>
              ))
            )}
          </EtatRequete>
        </Section>
      )}
    </Ecran>
  );
}
