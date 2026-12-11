import React, { useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Badge, Card } from '@/src/components/ui';
import { Ecran, EtatRequete, Grille, Ligne, LigneInfo, Section, Segments, Tuile, Vide } from '@/src/components/kit';
import { COLORS, LIENS_CONTACT } from '@/src/constants';
import { useMembre, usePretsDuMembre, useSortiesDuMembre, useVersementsDuMembre } from '@/src/hooks/useDonnees';
import { formatCurrency, formatDate } from '@/src/utils/format';
import {
  LIBELLE_RAISON_VERSEMENT,
  libelleSortie,
  nomComplet,
  pastillePret,
  pastilleSortie,
  pastilleVersement,
  situationMembre,
} from '@/src/utils/libelles';

type Vue = 'versements' | 'sorties' | 'emprunts';

/** Fiche d'un membre, consultable par tous les postes du bureau. */
export default function FicheMembre() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const membre = useMembre(id);
  const versements = useVersementsDuMembre(id);
  const sorties = useSortiesDuMembre(id);
  const prets = usePretsDuMembre(id);
  const [vue, setVue] = useState<Vue>('versements');

  const m = membre.data;
  const situation = m ? situationMembre(m) : null;

  return (
    <Ecran
      titre={m ? nomComplet(m) : 'Fiche membre'}
      sousTitre={m?.couriel}
      retour
      actualiser={[membre.refetch, versements.refetch, sorties.refetch, prets.refetch]}
    >
      <EtatRequete requete={membre}>
        {m && situation ? (
          <>
            <View style={{ flexDirection: 'row' }}>
              <Badge label={situation.libelle} color={situation.couleur} bgColor={situation.fond} />
            </View>
            <Card style={{ gap: 0 }}>
              <LigneInfo libelle="Téléphone" valeur={m.telephone} />
              <LigneInfo libelle="Compte activé" valeur={m.compteVerifie ? 'Oui' : 'Non (mot de passe provisoire)'} />
              <LigneInfo libelle="Inscription" valeur={m.inscriptionPayee ? 'Payée' : `Due : ${formatCurrency(m.detteInscription)}`} />
              <LigneInfo libelle="Solidarité" valeur={Number(m.detteSolidarite) > 0 ? `Due : ${formatCurrency(m.detteSolidarite)}` : 'À jour'} />
              {m.dateCreation ? <LigneInfo libelle="Enregistré le" valeur={formatDate(m.dateCreation)} /> : null}
              {m.dateDerniereConnexion ? (
                <LigneInfo libelle="Dernière connexion" valeur={formatDate(m.dateDerniereConnexion)} />
              ) : null}
            </Card>
            <View style={styles.contacts}>
              {contactsDe(m.telephone, m.couriel).map((c) => (
                <TouchableOpacity
                  key={c.libelle}
                  style={styles.contact}
                  onPress={() => void Linking.openURL(c.lien)}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.libelle} ${nomComplet(m)}`}
                >
                  <Feather name={c.icone} size={20} color={COLORS.primary} />
                  <Text style={styles.contactTexte}>{c.libelle}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Grille>
              <Tuile libelle="Épargne" valeur={formatCurrency(m.epargne)} icone="wallet-outline" />
              <Tuile libelle="Intérêts" valeur={formatCurrency(m.interet)} icone="trending-up-outline" couleur={COLORS.success} />
              <Tuile
                libelle="Reste à rembourser"
                valeur={formatCurrency(m.dette)}
                icone="cash-outline"
                couleur={Number(m.dette) > 0 ? COLORS.warning : COLORS.primary}
              />
            </Grille>
          </>
        ) : null}
      </EtatRequete>

      <Segments<Vue>
        options={[
          { cle: 'versements', libelle: 'Versements' },
          { cle: 'sorties', libelle: 'Sorties' },
          { cle: 'emprunts', libelle: 'Emprunts' },
        ]}
        valeur={vue}
        onChange={setVue}
      />

      {vue === 'versements' ? (
        <Section titre="Versements">
          <EtatRequete requete={versements}>
            {(versements.data ?? []).length === 0 ? (
              <Vide texte="Aucun versement." />
            ) : (
              (versements.data ?? []).map((v) => (
                <Ligne
                  key={v.id}
                  titre={LIBELLE_RAISON_VERSEMENT[v.raison] ?? v.raison}
                  sousTitre={formatDate(v.dateVersement)}
                  montant={v.montant}
                  pastille={pastilleVersement(v.statut)}
                />
              ))
            )}
          </EtatRequete>
        </Section>
      ) : null}

      {vue === 'sorties' ? (
        <Section titre="Aides, retraits et emprunts demandés">
          <EtatRequete requete={sorties}>
            {(sorties.data ?? []).length === 0 ? (
              <Vide texte="Aucune demande." />
            ) : (
              (sorties.data ?? []).map((s) => (
                <Ligne
                  key={s.id}
                  titre={libelleSortie(s.raison)}
                  sousTitre={formatDate(s.dateSortie)}
                  montant={s.montant}
                  pastille={pastilleSortie(s.statut, s.raison)}
                />
              ))
            )}
          </EtatRequete>
        </Section>
      ) : null}

      {vue === 'emprunts' ? (
        <Section titre="Emprunts">
          <EtatRequete requete={prets}>
            {(prets.data ?? []).length === 0 ? (
              <Vide texte="Aucun emprunt." />
            ) : (
              (prets.data ?? []).map((p) => (
                <Ligne
                  key={p.id}
                  titre={`Emprunt de ${formatCurrency(p.montant)}`}
                  sousTitre={`Échéance ${formatDate(p.dateEcheance)} · reste ${formatCurrency(p.montantARembourser)}`}
                  pastille={pastillePret(p)}
                />
              ))
            )}
          </EtatRequete>
        </Section>
      ) : null}
    </Ecran>
  );
}

/** Numéro camerounais au format international (237 suivi des 9 chiffres). */
function international(telephone: string): string {
  const chiffres = telephone.replace(/\D/g, '');
  return chiffres.startsWith('237') ? chiffres : `237${chiffres}`;
}

function contactsDe(telephone: string, couriel: string) {
  const numero = international(telephone);
  return [
    { libelle: 'Appeler', icone: 'phone' as const, lien: `${LIENS_CONTACT.appel}${numero}` },
    { libelle: 'WhatsApp', icone: 'message-circle' as const, lien: `${LIENS_CONTACT.whatsapp}${numero}` },
    { libelle: 'E-mail', icone: 'mail' as const, lien: `${LIENS_CONTACT.courriel}${couriel}` },
  ];
}

const styles = StyleSheet.create({
  contacts: { flexDirection: 'row', gap: 10 },
  contact: {
    flex: 1,
    height: 60,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  contactTexte: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
});
