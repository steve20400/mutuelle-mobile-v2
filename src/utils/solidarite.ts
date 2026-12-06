import type { Membre, ParametresGeneraux, Versement } from '@/src/api/types';

/**
 * Calcule le montant de solidarité versé par un membre.
 * Priorité aux versements de solidarité validés par le trésorier, avec repli
 * sur la cotisation de référence moins la dette restante si aucun historique
 * de versement n'est encore présent.
 */
export function calculerSolidariteVersee({
  versements,
  fiche,
  parametres,
}: {
  versements?: readonly Pick<Versement, 'raison' | 'statut' | 'montant'>[];
  fiche?: Pick<Membre, 'detteSolidarite' | 'solidaritePayee'> | null;
  parametres?: Pick<ParametresGeneraux, 'montantSolidarite'> | null;
}): number {
  const totalVersements = (versements ?? [])
    .filter((v) => v.raison === 'solidarite' && v.statut === 'accepte')
    .reduce((somme, v) => somme + Number(v.montant ?? 0), 0);

  if (totalVersements > 0) return totalVersements;

  const reference = Math.max(0, Number(parametres?.montantSolidarite ?? 0));
  if (!fiche || reference <= 0) return 0;

  const dette = Math.max(0, Number(fiche.detteSolidarite ?? 0));
  if (fiche.solidaritePayee || dette <= 0) return reference;
  if (dette < reference) return reference - dette;

  return 0;
}
