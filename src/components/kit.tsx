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
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, Input } from '@/src/components/ui';
import { SkeletonGroup, SkeletonLine } from '@/src/components/common/Loader';
import { COLORS } from '@/src/constants';
import { useAuthStore } from '@/src/store/authStore';
import { initiales, type Chip } from '@/src/utils/labels';
import { formatCurrency } from '@/src/utils/format';
import { describeError } from '@/src/api/client';
import { ROUTES } from '@/src/navigation/routes';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Écran ───────────────────────────────────────────────────────────────────
interface PageProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Flèche de retour au lieu de l'avatar (écrans de détail). */
  goBack?: boolean;
  /** Tirer vers le bas pour actualiser : fonctions de relecture des données affichées. */
  refresh?: (() => Promise<unknown>)[];
}

export function Page({ title, subtitle, children, goBack = false, refresh }: PageProps) {
  const { top, bottom } = useSafeAreaInsets();
  // Hors des onglets, rien ne sépare la fin de la page des boutons d'Android (affichage bord à bord) :
  // on ajoute leur hauteur au retrait du bas. Dans les onglets, la barre d'onglets s'en charge.
  const inTabs = React.useContext(BottomTabBarHeightContext) !== undefined;
  const router = useRouter();
  const member = useAuthStore((s) => s.session?.member);
  const [inProgress, setInProgress] = useState(false);

  // Les onglets restent montés : sans ceci, un écran garde les données de sa première visite
  // (par exemple l'éligibilité au prêt après la validation de la solidarité par le trésorier).
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  });
  const firstRender = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstRender.current) {
        firstRender.current = false;
        return;
      }
      refreshRef.current?.forEach((f) => {
        void f();
      });
    }, [])
  );

  const onRefresh = refresh
    ? async () => {
        setInProgress(true);
        try {
          await Promise.all(refresh.map((f) => f()));
        } finally {
          setInProgress(false);
        }
      }
    : undefined;

  return (
    <View style={styles.page}>
      <View style={[styles.pageHeader, { paddingTop: top + 12 }]}>
        {goBack ? (
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.root))}
            style={styles.headerButton}
            accessibilityRole="button"
            accessibilityLabel="Retour"
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {!goBack && member ? (
          <TouchableOpacity
            onPress={() => router.push(ROUTES.account)}
            style={styles.avatar}
            accessibilityRole="button"
            accessibilityLabel="Mon compte"
          >
            <Text style={styles.avatarText}>{initiales(member)}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        contentContainerStyle={[styles.contentArea, !inTabs && { paddingBottom: 40 + bottom }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={inProgress} onRefresh={onRefresh} tintColor={COLORS.primary} />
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
  title,
  children,
  trailing,
}: {
  title: string;
  children: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {trailing}
      </View>
      {children}
    </View>
  );
}

// ─── Tuiles de chiffres ──────────────────────────────────────────────────────
export function Tile({
  label,
  value,
  glyph,
  color: tint = COLORS.primary,
  hint: aid,
  loading = false,
  onPress,
}: {
  label: string;
  value: string;
  glyph?: IconName;
  color?: string;
  hint?: string;
  loading?: boolean;
  onPress?: () => void;
}) {
  return (
    <Card style={styles.tile} onPress={onPress}>
      <View style={styles.tileTop}>
        {glyph ? <Ionicons name={glyph} size={18} color={tint} /> : null}
        <Text style={styles.tileLabel} numberOfLines={2}>
          {label}
        </Text>
      </View>
      {loading ? (
        <SkeletonLine width="75%" height={22} />
      ) : (
        <Text style={[styles.tileValue, { color: tint }]} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      )}
      {aid ? <Text style={styles.tileHint}>{aid}</Text> : null}
    </Card>
  );
}

export function Grid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

// ─── Ligne de liste ──────────────────────────────────────────────────────────
export function Row({
  title,
  subtitle,
  montant: amount,
  chip,
  onPress,
  children,
}: {
  title: string;
  subtitle?: string;
  montant?: number;
  chip?: Chip;
  onPress?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Card style={styles.row} onPress={onPress}>
      <View style={styles.rowTop}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.rowTitle} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
        </View>
        {amount !== undefined ? <Text style={styles.rowAmount}>{formatCurrency(amount)}</Text> : null}
        {onPress ? <Ionicons name="chevron-forward" size={18} color={COLORS.gray[400]} /> : null}
      </View>
      {chip ? (
        <View style={{ flexDirection: 'row' }}>
          <Badge label={chip.label} color={chip.color} bgColor={chip.background} size="sm" />
        </View>
      ) : null}
      {children}
    </Card>
  );
}

// ─── Boutons d'une demande à traiter ─────────────────────────────────────────
export function DecisionButtons({
  onAccept,
  onReject,
  inProgress,
  acceptLabel = 'Accepter',
  rejectLabel = 'Refuser',
}: {
  onAccept: () => void;
  onReject: () => void;
  inProgress?: boolean;
  acceptLabel?: string;
  rejectLabel?: string;
}) {
  return (
    <View style={styles.decision}>
      <Button label={rejectLabel} variant="secondary" size="sm" onPress={onReject} disabled={inProgress} style={{ flex: 1 }} />
      <Button label={acceptLabel} size="sm" onPress={onAccept} isLoading={inProgress} style={{ flex: 1 }} />
    </View>
  );
}

// ─── Segments (onglets internes à un écran) ──────────────────────────────────
export function Segments<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { itemKey: T; label: string; count?: number }[];
  value: T;
  onChange: (itemKey: T) => void;
}) {
  return (
    <View style={styles.segments}>
      {options.map((o) => {
        const chosen = o.itemKey === value;
        return (
          <TouchableOpacity
            key={o.itemKey}
            onPress={() => onChange(o.itemKey)}
            style={[styles.segment, chosen && styles.segmentSelected]}
            accessibilityRole="tab"
            accessibilityState={{ selected: chosen }}
          >
            <Text style={[styles.segmentText, chosen && styles.segmentTextSelected]} numberOfLines={1}>
              {o.label}
              {o.count ? ` (${o.count})` : ''}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Encart d'information ────────────────────────────────────────────────────
const TONES = {
  info: { background: '#EFF6FF', edge: '#BFDBFE', text: '#1E3A8A', glyph: 'information-circle' as IconName },
  warning: { background: '#FFFBEB', edge: '#FDE68A', text: '#78350F', glyph: 'alert-circle' as IconName },
  success: { background: '#ECFDF5', edge: '#A7F3D0', text: '#064E3B', glyph: 'checkmark-circle' as IconName },
  error: { background: '#FEF2F2', edge: '#FECACA', text: '#7F1D1D', glyph: 'close-circle' as IconName },
};

export function Callout({
  tone = 'info',
  title,
  text,
  action,
  style,
}: {
  tone?: keyof typeof TONES;
  title?: string;
  text: string;
  action?: { label: string; onPress: () => void };
  style?: ViewStyle;
}) {
  const t = TONES[tone];
  return (
    <View style={[styles.callout, { backgroundColor: t.background, borderColor: t.edge }, style]}>
      <Ionicons name={t.glyph} size={20} color={t.text} />
      <View style={{ flex: 1, gap: 4 }}>
        {title ? <Text style={[styles.calloutTitle, { color: t.text }]}>{title}</Text> : null}
        <Text style={[styles.calloutText, { color: t.text }]}>{text}</Text>
        {action ? (
          <TouchableOpacity onPress={action.onPress} accessibilityRole="button">
            <Text style={[styles.calloutAction, { color: t.text }]}>{action.label} →</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

// ─── États de chargement ─────────────────────────────────────────────────────
export interface DisplayableQuery {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

/** Affiche un skeleton animé pendant le premier chargement, ou l'erreur avec un bouton Réessayer. */
export function QueryStatus({
  request,
  skeleton = 'rows',
  count = 3,
  children,
}: {
  request: DisplayableQuery;
  skeleton?: 'tiles' | 'rows';
  count?: number;
  children: React.ReactNode;
}) {
  if (request.isLoading) {
    return <SkeletonGroup type={skeleton} count={count} />;
  }
  if (request.isError) {
    return (
      <Callout
        tone="error"
        title="Chargement impossible"
        text={describeError(request.error)}
        action={{ label: 'Réessayer', onPress: () => void request.refetch() }}
      />
    );
  }
  return <>{children}</>;
}

export function Empty({ text }: { text: string }) {
  return (
    <View style={styles.blank}>
      <Ionicons name="file-tray-outline" size={28} color={COLORS.gray[400]} />
      <Text style={styles.blankText}>{text}</Text>
    </View>
  );
}

// ─── Saisie d'un montant ─────────────────────────────────────────────────────
export function AmountField({
  label,
  value,
  onChange,
  error: errorText,
  hint: aid,
  locked = false,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  hint?: string;
  /** Saisie visible mais fermée (exemple : solidarité déjà entièrement versée). */
  locked?: boolean;
}) {
  return (
    <View style={locked ? styles.fieldDisabled : undefined} accessibilityState={{ disabled: locked }}>
      <Input
        label={label}
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^\d\s]/g, ''))}
        keyboardType="number-pad"
        placeholder={locked ? 'Rien à verser' : '0'}
        editable={!locked}
        error={errorText}
        hint={aid}
        rightIcon={<Text style={styles.currencyCode}>FCFA</Text>}
      />
    </View>
  );
}

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoRowLabel}>{label}</Text>
      <Text style={styles.infoRowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.gray[50] },
  pageHeader: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: { padding: 4 },
  title: { color: COLORS.white, fontSize: 19, fontWeight: '800' },
  subtitle: { color: '#C7D2E3', fontSize: 13, marginTop: 2 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: '#3B5578',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  contentArea: { padding: 16, gap: 18, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.gray[800] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%', gap: 6, padding: 14 },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileLabel: { fontSize: 12, color: COLORS.gray[500], fontWeight: '600', flex: 1 },
  tileValue: { fontSize: 18, fontWeight: '800' },
  tileHint: { fontSize: 11, color: COLORS.gray[500] },
  row: { gap: 8, padding: 14 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: COLORS.gray[900] },
  rowSubtitle: { fontSize: 12, color: COLORS.gray[500] },
  rowAmount: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  decision: { flexDirection: 'row', gap: 10, marginTop: 4 },
  segments: {
    flexDirection: 'row',
    backgroundColor: COLORS.gray[200],
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segment: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segmentSelected: { backgroundColor: COLORS.white },
  segmentText: { fontSize: 13, fontWeight: '600', color: COLORS.gray[600] },
  segmentTextSelected: { color: COLORS.primary },
  callout: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
  calloutTitle: { fontSize: 14, fontWeight: '700' },
  calloutText: { fontSize: 13, lineHeight: 19 },
  calloutAction: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  etat: { alignItems: 'center', padding: 24, gap: 8 },
  statusText: { color: COLORS.gray[500], fontSize: 13 },
  blank: { alignItems: 'center', padding: 20, gap: 6 },
  blankText: { color: COLORS.gray[500], fontSize: 13, textAlign: 'center' },
  currencyCode: { color: COLORS.gray[500], fontWeight: '700', fontSize: 12 },
  fieldDisabled: { opacity: 0.45 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
    gap: 12,
  },
  infoRowLabel: { color: COLORS.gray[500], fontSize: 13, flexShrink: 1 },
  infoRowValue: { color: COLORS.gray[900], fontSize: 13, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
});