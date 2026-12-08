import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button, Card, Badge } from '@/src/components/ui';
import {
  ChampMontant,
  Ecran,
  Encart,
  EtatRequete,
  Ligne,
  LigneInfo,
  Section,
  Vide,
} from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { Pret } from '@/src/api/types';
import { COLORS } from '@/src/constants';
import {
  useAction,
  useEligibilitePret,
  useMembreConnecte,
  useParametres,
  usePretsDuMembre,
  useRemboursementsDuPret,
  useSortiesDuMembre,
} from '@/src/hooks/useDonnees';
import { useAuthStore } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { estPret, lireMontant, pastillePret, pastilleRemboursement, pastilleSortie } from '@/src/utils/libelles';

export default function MesEmprunts() {
  const id = useAuthStore((s) => s.session?.membre.id);
  const membre = useMembreConnecte();
  const eligibilite = useEligibilitePret(id);
  const parametres = useParametres();
  const prets = usePretsDuMembre(id);
  const sorties = useSortiesDuMembre(id);
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<string>();

  const demander = useAction(
    (montant: number) => api.sorties.demanderPret(id!, montant),
    'Demande envoyée au secrétaire général.'
  );

  const taux = Number(parametres.data?.tauxInteretEmprunts ?? 0);
  const duree = parametres.data?.dureeMaximaleEmprunt ?? 3;
  const plafond = Number(
    eligibilite.data?.montantMaximum ??
      Number(membre.data?.epargne ?? 0) * Number(parametres.data?.facteurEmprunt ?? 0)
  );

  // ── Éligibilité calculée localement ─────────────────────────────────────────
  // Le serveur vérifie parfois un drapeau booléen (solidaritePayee) qui peut
  // rester périmé après le dernier paiement. On dérive l'éligibilité depuis les
  // montants numériques du compte membre, qui sont toujours synchronisés par le
  // service de paiement (unpaidSolidarityAmount est décrémenté à chaque versement).
  const detteSolidarite   = Number(membre.data?.detteSolidarite   ?? 1);  // 1 = inconnu → bloquant
  const detteEmprunt      = Number(membre.data?.dette              ?? 0);
  const inscriptionPayee  = membre.data?.inscriptionPayee          ?? false;

  const eligibleLocal = inscriptionPayee && detteSolidarite === 0 && detteEmprunt === 0 && plafond > 0;

  const messageIneligibilite: string = !inscriptionPayee
    ? "Votre inscription n'est pas encore soldée."
    : detteSolidarite > 0
    ? `Il vous reste ${formatCurrency(detteSolidarite)} de solidarité à verser.`
    : detteEmprunt > 0
    ? "Vous avez déjà un emprunt en cours. Remboursez-le avant d'en demander un autre."
    : plafond <= 0
    ? "Votre épargne est insuffisante pour emprunter."
    : "Conditions d'emprunt non remplies.";

  const montant = lireMontant(saisie);
  const interets = Number.isFinite(montant) ? Math.floor(montant * taux) : 0;
  const demandesEnCours = (sorties.data ?? []).filter(
    (s) => estPret(s.raison) && (s.statut === 'en_attente_secretaire_general' || s.statut === 'en_attente_tresorier')
  );
  const listePrets = [...(prets.data ?? [])].sort((a, b) => (a.datePret < b.datePret ? 1 : -1));

  const envoyer = async () => {
    if (!Number.isFinite(montant) || montant <= 0) {
      setErreur('Saisissez un montant supérieur à 0.');
      return;
    }
    if (plafond > 0 && montant > plafond) {
      setErreur(`Votre plafond est de ${formatCurrency(plafond)} (épargne × ${parametres.data?.facteurEmprunt ?? '?'}).`);
      return;
    }
    setErreur(undefined);
    const ok = await confirmer({
      titre: 'Demander un emprunt',
      message:
        `Montant demandé : ${formatCurrency(montant)}\n` +
        `Intérêts retenus à l'octroi : ${formatCurrency(interets)}\n` +
        `Vous recevrez : ${formatCurrency(montant - interets)}\n` +
        `À rembourser sous ${duree} mois : ${formatCurrency(montant)}`,
      confirmer: 'Envoyer la demande',
    });
    if (ok) demander.mutate(montant, { onSuccess: () => setSaisie('') });
  };

  return (
    <Ecran
      titre="Mes emprunts"
      sousTitre="Demander, suivre et rembourser"
      actualiser={[membre.refetch, eligibilite.refetch, parametres.refetch, prets.refetch, sorties.refetch]}
    >
      <Section titre="Nouvelle demande">
        {/* On attend les données du membre (source de vérité) ; eligibilite est
            maintenant optionnel (sert uniquement à récupérer montantMaximum). */}
        <EtatRequete requete={membre}>
          {!eligibleLocal ? (
            <Encart ton="attention" titre="Emprunt indisponible pour le moment" texte={messageIneligibilite} />
          ) : (
            <>
              <Encart
                ton="info"
                texte={`Vous pouvez emprunter jusqu'à ${formatCurrency(plafond)}. Les intérêts (${(taux * 100).toLocaleString('fr-FR')} %) sont retenus à l'octroi et partagés entre les épargnants ; vous remboursez le montant emprunté sous ${duree} mois.`}
              />
              <ChampMontant label="Montant souhaité" valeur={saisie} onChange={setSaisie} erreur={erreur} />
              {Number.isFinite(montant) && montant > 0 ? (
                <Card style={{ gap: 0 }}>
                  <LigneInfo libelle="Intérêts retenus" valeur={formatCurrency(interets)} />
                  <LigneInfo libelle="Vous recevrez" valeur={formatCurrency(montant - interets)} />
                  <LigneInfo libelle="À rembourser" valeur={formatCurrency(montant)} />
                </Card>
              ) : null}
              <Button label="Envoyer la demande" onPress={envoyer} isLoading={demander.isPending} />
            </>
          )}
        </EtatRequete>
      </Section>

      {demandesEnCours.length > 0 ? (
        <Section titre="Demandes en cours d'examen">
          {demandesEnCours.map((s) => (
            <Ligne
              key={s.id}
              titre="Demande d'emprunt"
              sousTitre={formatDate(s.dateSortie)}
              montant={s.montant}
              pastille={pastilleSortie(s.statut, s.raison)}
            />
          ))}
        </Section>
      ) : null}

      <Section titre="Mes emprunts">
        <EtatRequete requete={prets}>
          {listePrets.length === 0 ? (
            <Vide texte="Vous n'avez aucun emprunt." />
          ) : (
            listePrets.map((p) => <CartePret key={p.id} pret={p} />)
          )}
        </EtatRequete>
      </Section>
    </Ecran>
  );
}

function CartePret({ pret }: { pret: Pret }) {
  const [ouvert, setOuvert] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<string>();
  const remboursements = useRemboursementsDuPret(ouvert ? pret.id : null);
  const rembourser = useAction(
    (montant: number) => api.remboursements.demander(pret.id, montant),
    'Remboursement déclaré. Le trésorier va le valider.'
  );
  const pastille = pastillePret(pret);
  const reste = Number(pret.montantARembourser ?? 0);
  const enAttente = (remboursements.data ?? []).some((r) => r.statut === 'en_attente_tr');

  const declarer = async () => {
    const montant = lireMontant(saisie);
    if (!Number.isFinite(montant) || montant <= 0) {
      setErreur('Saisissez un montant supérieur à 0.');
      return;
    }
    if (montant > reste) {
      setErreur(`Le montant dépasse le reste à rembourser (${formatCurrency(reste)}).`);
      return;
    }
    setErreur(undefined);
    const ok = await confirmer({
      titre: 'Déclarer un remboursement',
      message: `Vous déclarez avoir remis ${formatCurrency(montant)} au trésorier pour cet emprunt.`,
    });
    if (ok) rembourser.mutate(montant, { onSuccess: () => setSaisie('') });
  };

  return (
    <Card style={styles.carte}>
      <TouchableOpacity onPress={() => setOuvert((o) => !o)} style={styles.carteHaut} accessibilityRole="button">
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.carteTitre}>Emprunt de {formatCurrency(pret.montant)}</Text>
          <Text style={styles.carteSous}>
            Accordé le {formatDate(pret.datePret)} · échéance le {formatDate(pret.dateEcheance)}
          </Text>
        </View>
        <Badge label={pastille.libelle} color={pastille.couleur} bgColor={pastille.fond} size="sm" />
      </TouchableOpacity>
      <LigneInfo libelle="Reste à rembourser" valeur={formatCurrency(reste)} />

      {ouvert ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.sousTitre}>Remboursements</Text>
          <EtatRequete requete={remboursements}>
            {(remboursements.data ?? []).length === 0 ? (
              <Text style={styles.carteSous}>Aucun remboursement déclaré.</Text>
            ) : (
              (remboursements.data ?? []).map((r) => {
                const p = pastilleRemboursement(r.statut);
                return (
                  <View key={r.id} style={styles.remboursement}>
                    <Text style={styles.carteSous}>{formatDate(r.dateRemboursement)}</Text>
                    <Text style={styles.montant}>{formatCurrency(r.montant)}</Text>
                    <Badge label={p.libelle} color={p.couleur} bgColor={p.fond} size="sm" />
                  </View>
                );
              })
            )}
          </EtatRequete>
          {pret.statut !== 'rembourse' && reste > 0 ? (
            enAttente ? (
              <Encart ton="attention" texte="Un remboursement attend la validation du trésorier." />
            ) : (
              <>
                <ChampMontant label="Montant remboursé" valeur={saisie} onChange={setSaisie} erreur={erreur} />
                <Button label="Déclarer le remboursement" onPress={declarer} isLoading={rembourser.isPending} />
              </>
            )
          ) : null}
        </View>
      ) : (
        <TouchableOpacity onPress={() => setOuvert(true)}>
          <Text style={styles.lien}>
            {pret.statut === 'rembourse' ? 'Voir les remboursements' : 'Rembourser ou voir le détail'}
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  carte: { gap: 8, padding: 14 },
  carteHaut: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  carteTitre: { fontSize: 15, fontWeight: '800', color: COLORS.gray[900] },
  carteSous: { fontSize: 12, color: COLORS.gray[500] },
  sousTitre: { fontSize: 13, fontWeight: '700', color: COLORS.gray[700], marginTop: 4 },
  remboursement: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  montant: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  lien: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
});
