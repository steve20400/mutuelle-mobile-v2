import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Button } from '@/src/components/ui';
import { Ecran, Encart, EtatRequete, LigneInfo, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { useDeconnexion } from '@/src/hooks/useAuth';
import { useAction, useMembreConnecte, useVersementsDuMembre } from '@/src/hooks/useDonnees';
import { useAuthStore } from '@/src/store/authStore';
import { confirmer } from '@/src/utils/confirmer';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { ROUTES } from '@/src/navigation/routes';

/**
 * Étape 2 : le droit d'inscription. Le membre remet la somme au trésorier, la déclare ici,
 * puis le trésorier la valide ; l'accès complet s'ouvre dès la validation.
 */
export default function PayerInscription() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const deconnecter = useDeconnexion();
  const membre = useMembreConnecte();
  const versements = useVersementsDuMembre(session?.membre.id);
  const declarer = useAction(
    (montant: number) => api.versements.inscription(session!.membre.id, montant),
    'Paiement déclaré. Le trésorier va le valider.'
  );

  const fiche = membre.data ?? session?.membre;
  const inscriptionPayee = !!fiche?.inscriptionPayee;

  useEffect(() => {
    if (inscriptionPayee) router.replace(ROUTES.membre.accueil);
  }, [inscriptionPayee, router]);

  if (!session || !fiche) return <Redirect href={ROUTES.auth.connexion} />;

  const montant = Number(fiche.detteInscription ?? 0);
  const enAttente = (versements.data ?? []).find(
    (v) => v.raison === 'inscription' && v.statut === 'en_attente'
  );
  const refuse = (versements.data ?? []).find((v) => v.raison === 'inscription' && v.statut === 'refuse');

  const surDeclaration = async () => {
    const ok = await confirmer({
      titre: "Déclarer le paiement de l'inscription",
      message: `Vous déclarez avoir remis ${formatCurrency(montant)} au trésorier. Il validera à réception de la somme.`,
    });
    if (ok) declarer.mutate(montant);
  };

  return (
    <Ecran
      titre="Droit d'inscription"
      sousTitre="Étape 2 sur 2"
      actualiser={[membre.refetch, versements.refetch]}
    >
      <Encart texte="L'inscription est payée une seule fois. Elle ouvre l'accès à l'épargne, aux emprunts et aux aides." />

      <EtatRequete requete={membre}>
        <Section titre="Montant à régler">
          <View>
            <LigneInfo libelle="Droit d'inscription restant" valeur={formatCurrency(montant)} />
            <LigneInfo libelle="Cotisation de solidarité" valeur={formatCurrency(fiche.detteSolidarite)} />
          </View>
        </Section>

        {enAttente ? (
          <Encart
            ton="attention"
            titre="Paiement en attente de validation"
            texte={`Déclaré le ${formatDateTime(enAttente.dateVersement)} pour ${formatCurrency(enAttente.montant)}. Dès que le trésorier l'aura validé, tirez l'écran vers le bas pour actualiser.`}
          />
        ) : montant > 0 ? (
          <>
            {refuse ? (
              <Encart
                ton="erreur"
                texte="Votre précédente déclaration a été refusée par le trésorier. Vérifiez avec lui avant de déclarer à nouveau."
              />
            ) : null}
            <Button
              label={`J'ai remis ${formatCurrency(montant)} au trésorier`}
              onPress={surDeclaration}
              isLoading={declarer.isPending}
            />
          </>
        ) : (
          <Encart
            ton="attention"
            titre="Montant non défini"
            texte="Aucun montant d'inscription n'est enregistré pour votre compte. Contactez le secrétaire général."
          />
        )}
      </EtatRequete>

      <Button label="Actualiser" variant="secondary" onPress={() => void membre.refetch()} />
      <Button label="Se déconnecter" variant="ghost" onPress={deconnecter} />
    </Ecran>
  );
}
