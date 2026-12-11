import type { Member, GeneralSettings, Payment } from '@/src/api/types';

/**
 * Calcule le montant de solidarité versé par un membre.
 * Priorité aux versements de solidarité validés par le trésorier, avec repli
 * sur la cotisation de référence moins la dette restante si aucun historique
 * de versement n'est encore présent.
 */
export function computeSolidarityPaid({
  payments,
  profile,
  settings,
}: {
  payments?: readonly Pick<Payment, 'raison' | 'statut' | 'montant'>[];
  profile?: Pick<Member, 'detteSolidarite' | 'solidaritePayee'> | null;
  settings?: Pick<GeneralSettings, 'montantSolidarite'> | null;
}): number {
  const paymentsTotal = (payments ?? [])
    .filter((v) => v.raison === 'solidarite' && v.statut === 'accepte')
    .reduce((total, v) => total + Number(v.montant ?? 0), 0);

  if (paymentsTotal > 0) return paymentsTotal;

  const reference = Math.max(0, Number(settings?.montantSolidarite ?? 0));
  if (!profile || reference <= 0) return 0;

  const debt = Math.max(0, Number(profile.detteSolidarite ?? 0));
  if (profile.solidaritePayee || debt <= 0) return reference;
  if (debt < reference) return reference - debt;

  return 0;
}
