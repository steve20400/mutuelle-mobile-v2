import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Button } from '@/src/components/ui';
import { Page, Callout, QueryStatus, InfoRow, Section } from '@/src/components/kit';
import { api } from '@/src/api/services';
import { useSignOut } from '@/src/hooks/useAuth';
import { useAction, useCurrentMember, useMemberPayments } from '@/src/hooks/useData';
import { useAuthStore } from '@/src/store/authStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { ROUTES } from '@/src/navigation/routes';

/**
 * Étape 2 : le droit d'inscription. Le membre remet la somme au trésorier, la déclare ici,
 * puis le trésorier la valide ; l'accès complet s'ouvre dès la validation.
 */
export default function PayRegistration() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const signOut = useSignOut();
  const member = useCurrentMember();
  const payments = useMemberPayments(session?.member.id);
  const declare = useAction(
    (amount: number) => api.payments.registration(session!.member.id, amount),
    'Paiement déclaré. Le trésorier va le valider.'
  );

  const profile = member.data ?? session?.member;
  const inscriptionPayee = !!profile?.inscriptionPayee;

  useEffect(() => {
    if (inscriptionPayee) router.replace(ROUTES.member.home);
  }, [inscriptionPayee, router]);

  if (!session || !profile) return <Redirect href={ROUTES.auth.signIn} />;

  const amount = Number(profile.detteInscription ?? 0);
  const pending = (payments.data ?? []).find(
    (v) => v.raison === 'inscription' && v.statut === 'en_attente'
  );
  const rejected = (payments.data ?? []).find((v) => v.raison === 'inscription' && v.statut === 'refuse');

  const onDeclare = async () => {
    const ok = await askConfirmation({
      title: "Déclarer le paiement de l'inscription",
      message: `Vous déclarez avoir remis ${formatCurrency(amount)} au trésorier. Il validera à réception de la somme.`,
    });
    if (ok) declare.mutate(amount);
  };

  return (
    <Page
      title="Droit d'inscription"
      subtitle="Étape 2 sur 2"
      refresh={[member.refetch, payments.refetch]}
    >
      <Callout text="L'inscription est payée une seule fois. Elle ouvre l'accès à l'épargne, aux emprunts et aux aides." />

      <QueryStatus request={member}>
        <Section title="Montant à régler">
          <View>
            <InfoRow label="Droit d'inscription restant" value={formatCurrency(amount)} />
            <InfoRow label="Cotisation de solidarité" value={formatCurrency(profile.detteSolidarite)} />
          </View>
        </Section>

        {pending ? (
          <Callout
            tone="warning"
            title="Paiement en attente de validation"
            text={`Déclaré le ${formatDateTime(pending.dateVersement)} pour ${formatCurrency(pending.montant)}. Dès que le trésorier l'aura validé, tirez l'écran vers le bas pour actualiser.`}
          />
        ) : amount > 0 ? (
          <>
            {rejected ? (
              <Callout
                tone="error"
                text="Votre précédente déclaration a été refusée par le trésorier. Vérifiez avec lui avant de déclarer à nouveau."
              />
            ) : null}
            <Button
              label={`J'ai remis ${formatCurrency(amount)} au trésorier`}
              onPress={onDeclare}
              isLoading={declare.isPending}
            />
          </>
        ) : (
          <Callout
            tone="warning"
            title="Montant non défini"
            text="Aucun montant d'inscription n'est enregistré pour votre compte. Contactez le secrétaire général."
          />
        )}
      </QueryStatus>

      <Button label="Actualiser" variant="secondary" onPress={() => void member.refetch()} />
      <Button label="Se déconnecter" variant="ghost" onPress={signOut} />
    </Page>
  );
}
