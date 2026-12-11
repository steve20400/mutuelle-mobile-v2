import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, Input } from '@/src/components/ui';
import { SkeletonGroupe, SkeletonLine } from '@/src/components/common/Loader';
import { COLORS } from '@/src/constants';
import { useAuthStore } from '@/src/store/authStore';
import { initiales, type Pastille } from '@/src/utils/libelles';
import { formatCurrency } from '@/src/utils/format';
import { messageErreur } from '@/src/api/client';
import { ROUTES } from '@/src/navigation/routes';

type Icone = React.ComponentProps<typeof Ionicons>['name'];

// ─── Écran ───────────────────────────────────────────────────────────────────
interface EcranProps {
  titre: string;
  sousTitre?: string;
  children: React.ReactNode;
  /** Flèche de retour au lieu de l'avatar (écrans de détail). */
  retour?: boolean;
  /** Tirer vers le bas pour actualiser : fonctions de relecture des données affichées. */
  actualiser?: (() => Promise<unknown>)[];
}

export function Ecran({ titre, sousTitre, children, retour = false, actualiser }: EcranProps) {
  const { top } = useSafeAreaInsets();
  const router = useRouter();
  const membre = useAuthStore((s) => s.session?.membre);
  const [enCours, setEnCours] = useState(false);

  // Les onglets restent montés : sans ceci, un écran garde les données de sa première visite
  // (par exemple l'éligibilité au prêt après la validation de la solidarité par le trésorier).
  const actualiserRef = useRef(actualiser);
  useEffect(() => {
    actualiserRef.current = actualiser;
  });
  const premierAffichage = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (premierAffichage.current) {
        premierAffichage.current = false;
        return;
      }
      actualiserRef.current?.forEach((f) => {
        void f();
      });
    }, [])
  );

  const surActualisation = actualiser
    ? async () => {
        setEnCours(true);
        try {
          await Promise.all(actualiser.map((f) => f()));
        } finally {
          setEnCours(false);
        }
      }
    : undefined;

  return (
    <View style={styles.ecran}>
      <View style={[styles.entete, { paddingTop: top + 14 }]}>
        {retour ? (
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.racine))}
            style={styles.boutonEntete}
            accessibilityRole="button"
            accessibilityLabel="Retour"
          >
            <Ionicons name="chevron-back" size={24} color={COLORS.primary} />
            <Text style={styles.retourTexte}>Retour</Text>
          </TouchableOpacity>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={styles.titre} numberOfLines={1}>
            {titre}
          </Text>
          {sousTitre ? (
            <Text style={styles.sousTitre} numberOfLines={2}>
              {sousTitre}
            </Text>
          ) : null}
        </View>
        {!retour && membre ? (
          <TouchableOpacity
            onPress={() => router.push(ROUTES.compte)}
            style={styles.avatar}
            accessibilityRole="button"
            accessibilityLabel="Mon compte"
          >
            <Text style={styles.avatarTexte}>{initiales(membre)}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        contentContainerStyle={styles.contenu}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          surActualisation ? (
            <RefreshControl refreshing={enCours} onRefresh={surActualisation} tintColor={COLORS.primary} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── Section ─────────────────────────────────────────────────────────────────
export function Section({
  titre,
  children,
  droite,
}: {
  titre: string;
  children: React.ReactNode;
  droite?: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionEntete}>
        <Text style={styles.sectionTitre}>{titre}</Text>
        {droite}
      </View>
      {children}
    </View>
  );
}

// ─── Tuiles de chiffres ──────────────────────────────────────────────────────
export function Tuile({
  libelle,
  valeur,
  icone,
  couleur = COLORS.primary,
  aide,
  chargement = false,
  onPress,
}: {
  libelle: string;
  valeur: string;
  icone?: Icone;
  couleur?: string;
  aide?: string;
  chargement?: boolean;
  onPress?: () => void;
}) {
  return (
    <Card style={styles.tuile} onPress={onPress}>
      <View style={styles.tuileHaut}>
        {icone ? <Ionicons name={icone} size={18} color={couleur} /> : null}
        <Text style={styles.tuileLibelle} numberOfLines={2}>
          {libelle}
        </Text>
      </View>
      {chargement ? (
        <SkeletonLine width="75%" height={22} />
      ) : (
        <Text style={[styles.tuileValeur, { color: couleur }]} numberOfLines={1} adjustsFontSizeToFit>
          {valeur}
        </Text>
      )}
      {aide ? <Text style={styles.tuileAide}>{aide}</Text> : null}
    </Card>
  );
}

export function Grille({ children }: { children: React.ReactNode }) {
  return <View style={styles.grille}>{children}</View>;
}

// ─── Ligne de liste ──────────────────────────────────────────────────────────
export function Ligne({
  titre,
  sousTitre,
  montant,
  pastille,
  onPress,
  children,
}: {
  titre: string;
  sousTitre?: string;
  montant?: number;
  pastille?: Pastille;
  onPress?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Card style={styles.ligne} onPress={onPress}>
      <View style={styles.ligneHaut}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.ligneTitre} numberOfLines={2}>
            {titre}
          </Text>
          {sousTitre ? <Text style={styles.ligneSousTitre}>{sousTitre}</Text> : null}
        </View>
        {montant !== undefined ? <Text style={styles.ligneMontant}>{formatCurrency(montant)}</Text> : null}
        {onPress ? <Ionicons name="chevron-forward" size={18} color={COLORS.gray[400]} /> : null}
      </View>
      {pastille ? (
        <View style={{ flexDirection: 'row' }}>
          <Badge label={pastille.libelle} color={pastille.couleur} bgColor={pastille.fond} size="sm" />
        </View>
      ) : null}
      {children}
    </Card>
  );
}

// ─── Boutons d'une demande à traiter ─────────────────────────────────────────
export function BoutonsDecision({
  onAccepter,
  onRefuser,
  enCours,
  libelleAccepter = 'Accepter',
  libelleRefuser = 'Refuser',
}: {
  onAccepter: () => void;
  onRefuser: () => void;
  enCours?: boolean;
  libelleAccepter?: string;
  libelleRefuser?: string;
}) {
  return (
    <View style={styles.decision}>
      <Button label={libelleRefuser} variant="secondary" size="sm" onPress={onRefuser} disabled={enCours} style={{ flex: 1 }} />
      <Button label={libelleAccepter} size="sm" onPress={onAccepter} isLoading={enCours} style={{ flex: 1 }} />
    </View>
  );
}

// ─── Segments (onglets internes à un écran) ──────────────────────────────────
export function Segments<T extends string>({
  options,
  valeur,
  onChange,
}: {
  options: { cle: T; libelle: string; compte?: number }[];
  valeur: T;
  onChange: (cle: T) => void;
}) {
  return (
    <View style={styles.segments}>
      {options.map((o) => {
        const choisi = o.cle === valeur;
        return (
          <TouchableOpacity
            key={o.cle}
            onPress={() => onChange(o.cle)}
            style={[styles.segment, choisi && styles.segmentChoisi]}
            accessibilityRole="tab"
            accessibilityState={{ selected: choisi }}
          >
            <Text style={[styles.segmentTexte, choisi && styles.segmentTexteChoisi]} numberOfLines={1}>
              {o.libelle}
              {o.compte ? ` (${o.compte})` : ''}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Encart d'information ────────────────────────────────────────────────────
const TONS = {
  info: { fond: '#EFF4FF', bord: '#C7D7FE', texte: '#1E3A8A', icone: 'information-circle' as Icone },
  attention: { fond: '#F5F0FF', bord: '#DDD6FE', texte: '#5B21B6', icone: 'alert-circle' as Icone },
  succes: { fond: '#FFF7ED', bord: '#FED7AA', texte: '#9A3412', icone: 'checkmark-circle' as Icone },
  erreur: { fond: '#FFF1F2', bord: '#FECDD3', texte: '#881337', icone: 'close-circle' as Icone },
};

export function Encart({
  ton = 'info',
  titre,
  texte,
  action,
  style,
}: {
  ton?: keyof typeof TONS;
  titre?: string;
  texte: string;
  action?: { libelle: string; onPress: () => void };
  style?: ViewStyle;
}) {
  const t = TONS[ton];
  return (
    <View style={[styles.encart, { backgroundColor: t.fond, borderColor: t.bord }, style]}>
      <Ionicons name={t.icone} size={20} color={t.texte} />
      <View style={{ flex: 1, gap: 4 }}>
        {titre ? <Text style={[styles.encartTitre, { color: t.texte }]}>{titre}</Text> : null}
        <Text style={[styles.encartTexte, { color: t.texte }]}>{texte}</Text>
        {action ? (
          <TouchableOpacity onPress={action.onPress} accessibilityRole="button">
            <Text style={[styles.encartAction, { color: t.texte }]}>{action.libelle} →</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

// ─── États de chargement ─────────────────────────────────────────────────────
export interface RequeteAffichable {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

/** Affiche un skeleton animé pendant le premier chargement, ou l'erreur avec un bouton Réessayer. */
export function EtatRequete({
  requete,
  skeleton = 'lignes',
  nombre = 3,
  children,
}: {
  requete: RequeteAffichable;
  skeleton?: 'tuiles' | 'lignes';
  nombre?: number;
  children: React.ReactNode;
}) {
  if (requete.isLoading) {
    return <SkeletonGroupe type={skeleton} nombre={nombre} />;
  }
  if (requete.isError) {
    return (
      <Encart
        ton="erreur"
        titre="Chargement impossible"
        texte={messageErreur(requete.error)}
        action={{ libelle: 'Réessayer', onPress: () => void requete.refetch() }}
      />
    );
  }
  return <>{children}</>;
}

export function Vide({ texte }: { texte: string }) {
  return (
    <View style={styles.vide}>
      <Ionicons name="file-tray-outline" size={28} color={COLORS.gray[400]} />
      <Text style={styles.videTexte}>{texte}</Text>
    </View>
  );
}

// ─── Saisie d'un montant ─────────────────────────────────────────────────────
export function ChampMontant({
  label,
  valeur,
  onChange,
  erreur,
  aide,
  desactive = false,
}: {
  label: string;
  valeur: string;
  onChange: (texte: string) => void;
  erreur?: string;
  aide?: string;
  /** Saisie visible mais fermée (exemple : solidarité déjà entièrement versée). */
  desactive?: boolean;
}) {
  return (
    <View style={desactive ? styles.champDesactive : undefined} accessibilityState={{ disabled: desactive }}>
      <Input
        label={label}
        value={valeur}
        onChangeText={(t) => onChange(t.replace(/[^\d\s]/g, ''))}
        keyboardType="number-pad"
        placeholder={desactive ? 'Rien à verser' : '0'}
        editable={!desactive}
        error={erreur}
        hint={aide}
        rightIcon={<Text style={styles.devise}>FCFA</Text>}
      />
    </View>
  );
}

export function LigneInfo({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View style={styles.ligneInfo}>
      <Text style={styles.ligneInfoLibelle}>{libelle}</Text>
      <Text style={styles.ligneInfoValeur}>{valeur}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: COLORS.gray[50] },
  entete: {
    backgroundColor: COLORS.gray[50],
    paddingHorizontal: 20,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  boutonEntete: { flexDirection: 'row', alignItems: 'center', marginLeft: -6, paddingVertical: 6, paddingRight: 8 },
  retourTexte: { color: COLORS.primary, fontSize: 17 },
  titre: { color: COLORS.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  sousTitre: { color: COLORS.gray[600], fontSize: 14, marginTop: 3 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  avatarTexte: { color: COLORS.ink, fontWeight: '700', fontSize: 15 },
  contenu: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 130, width: '100%', maxWidth: 720, alignSelf: 'center' },
  section: { gap: 10 },
  sectionEntete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitre: { fontSize: 19, fontWeight: '700', color: COLORS.ink, letterSpacing: -0.3 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tuile: { flexGrow: 1, flexBasis: '45%', gap: 6, padding: 14 },
  tuileHaut: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tuileLibelle: { fontSize: 12, color: COLORS.gray[600], fontWeight: '600', flex: 1 },
  tuileValeur: { fontSize: 21, fontWeight: '800', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  tuileAide: { fontSize: 12, color: COLORS.gray[600] },
  ligne: { gap: 8, padding: 14 },
  ligneHaut: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ligneTitre: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  ligneSousTitre: { fontSize: 13, color: COLORS.gray[600] },
  ligneMontant: { fontSize: 15, fontWeight: '800', color: COLORS.ink, fontVariant: ['tabular-nums'] },
  decision: { flexDirection: 'row', gap: 10, marginTop: 4 },
  segments: {
    flexDirection: 'row',
    backgroundColor: '#EAE6E2',
    borderRadius: 12,
    padding: 3,
    gap: 3,
  },
  segment: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentChoisi: {
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentTexte: { fontSize: 14, fontWeight: '600', color: COLORS.gray[600] },
  segmentTexteChoisi: { color: COLORS.ink },
  encart: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, borderWidth: 1 },
  encartTitre: { fontSize: 14, fontWeight: '700' },
  encartTexte: { fontSize: 14, lineHeight: 20 },
  encartAction: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  etat: { alignItems: 'center', padding: 24, gap: 8 },
  etatTexte: { color: COLORS.gray[600], fontSize: 13 },
  vide: { alignItems: 'center', padding: 20, gap: 6 },
  videTexte: { color: COLORS.gray[600], fontSize: 13, textAlign: 'center' },
  devise: { color: COLORS.gray[600], fontWeight: '700', fontSize: 13 },
  champDesactive: { opacity: 0.45 },
  ligneInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[200],
    gap: 12,
  },
  ligneInfoLibelle: { color: COLORS.gray[600], fontSize: 14, flexShrink: 1 },
  ligneInfoValeur: { color: COLORS.ink, fontSize: 14, fontWeight: '700', textAlign: 'right', flexShrink: 1, fontVariant: ['tabular-nums'] },
});
