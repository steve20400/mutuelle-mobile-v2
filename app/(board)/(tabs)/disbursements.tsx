import React, { useState } from 'react';
import { Page, DecisionButtons, Callout, QueryStatus, Row, Section, Segments, Empty } from '@/src/components/kit';
import { api } from '@/src/api/services';
import type { Disbursement } from '@/src/api/types';
import { useAction, usePendingDisbursementsSg, usePendingDisbursementsTr, useAllDisbursements } from '@/src/hooks/useData';
import { usePositionTitle } from '@/src/store/authStore';
import { askConfirmation } from '@/src/utils/confirm';
import { formatCurrency, formatDateTime } from '@/src/utils/format';
import { isLoan, disbursementLabel, fullName, disbursementChip } from '@/src/utils/labels';

type ViewName = 'to-process' | 'history';

/**
 * Argent qui sort (aides, retraits, emprunts) : le SG examine d'abord, le trésorier paie ensuite.
 * Le président et le commissaire aux comptes consultent l'historique.
 */
export default function Disbursements() {
  const positionTitle = usePositionTitle();
  const isSg = positionTitle === 'SECRETAIRE_GENERAL';
  const isTr = positionTitle === 'TRESORIER';
  const processed = isSg || isTr;

  const waitingSg = usePendingDisbursementsSg(isSg);
  const waitingTr = usePendingDisbursementsTr(isTr);
  const toProcess = isSg ? waitingSg : waitingTr;
  const [view, setView] = useState<ViewName>(processed ? 'to-process' : 'history');
  const history = useAllDisbursements(view === 'history');

  const accept = useAction(
    (s: Disbursement) => (isSg ? api.disbursements.acceptSg(s.id) : api.disbursements.acceptTr(s.id)),
    isSg ? 'Demande transmise au trésorier.' : 'Sortie payée et enregistrée.'
  );
  const reject = useAction(
    (s: Disbursement) => (isSg ? api.disbursements.rejectSg(s.id) : api.disbursements.rejectTr(s.id)),
    'Demande refusée.'
  );
  const busy = accept.isPending || reject.isPending;

  const decide = async (s: Disbursement, agreement: boolean) => {
    const what = `${disbursementLabel(s.raison)} de ${formatCurrency(s.montant)} pour ${fullName(s.membre)}`;
    const message = agreement
      ? isSg
        ? `${what}. La demande passera au trésorier, qui remettra l'argent.`
        : `${what}. Confirmez que vous remettez cette somme : elle sortira de la caisse${isLoan(s.raison) ? " d'épargne et l'emprunt démarrera" : ''}.`
      : `${what}. Le membre verra que sa demande est refusée.`;
    const ok = await askConfirmation({
      title: agreement ? (isSg ? 'Accepter la demande' : 'Payer la sortie') : 'Refuser la demande',
      message,
      askConfirmation: agreement ? (isSg ? 'Accepter' : 'Payer') : 'Refuser',
      destructive: !agreement,
    });
    if (ok) (agreement ? accept : reject).mutate(s);
  };

  const inProgress = (s: Disbursement) => busy && (accept.variables?.id === s.id || reject.variables?.id === s.id);

  return (
    <Page
      title="Sorties"
      subtitle={isSg ? 'Examiner les demandes des membres' : isTr ? "Remettre l'argent accordé" : 'Historique des sorties'}
      refresh={[...(processed ? [toProcess.refetch] : []), ...(view === 'history' ? [history.refetch] : [])]}
    >
      {processed ? (
        <Segments<ViewName>
          options={[
            { itemKey: 'to-process', label: isSg ? 'À examiner' : 'À payer', count: toProcess.data?.length },
            { itemKey: 'history', label: 'Historique' },
          ]}
          value={view}
          onChange={setView}
        />
      ) : null}

      {processed && view === 'to-process' ? (
        <Section title={isSg ? 'Demandes à examiner' : 'Demandes accordées par le SG'}>
          <Callout
            text={
              isSg
                ? "Vérifiez la situation du membre (épargne, dettes) avant d'accepter. Le back-end contrôle aussi l'éligibilité."
                : 'Payez seulement quand vous remettez réellement la somme au membre.'
            }
          />
          <QueryStatus count={3} request={toProcess}>
            {(toProcess.data ?? []).length === 0 ? (
              <Empty text="Aucune demande en attente." />
            ) : (
              (toProcess.data ?? []).map((s) => (
                <Row
                  key={s.id}
                  title={`${disbursementLabel(s.raison)} · ${fullName(s.membre)}`}
                  subtitle={`Demandé le ${formatDateTime(s.dateSortie)} · épargne ${formatCurrency(s.membre.epargne)} · dette ${formatCurrency(s.membre.dette)}`}
                  montant={s.montant}
                >
                  <DecisionButtons
                    acceptLabel={isSg ? 'Accepter' : 'Payer'}
                    onAccept={() => decide(s, true)}
                    onReject={() => decide(s, false)}
                    inProgress={inProgress(s)}
                  />
                </Row>
              ))
            )}
          </QueryStatus>
        </Section>
      ) : (
        <Section title="Historique des sorties">
          <QueryStatus count={5} request={history}>
            {(history.data ?? []).length === 0 ? (
              <Empty text="Aucune sortie." />
            ) : (
              [...(history.data ?? [])]
                .sort((a, b) => (a.dateSortie < b.dateSortie ? 1 : -1))
                .map((s) => (
                  <Row
                    key={s.id}
                    title={`${disbursementLabel(s.raison)} · ${fullName(s.membre)}`}
                    subtitle={formatDateTime(s.dateSortie)}
                    montant={s.montant}
                    chip={disbursementChip(s.statut, s.raison)}
                  />
                ))
            )}
          </QueryStatus>
        </Section>
      )}
    </Page>
  );
}
