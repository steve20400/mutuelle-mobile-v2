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
import { floatingTabBarClearance } from '@/src/components/common/TabBar';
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
  // L'application s'affiche bord à bord : la fin de la page doit dépasser la barre flottante
  // (dans les onglets) ou les boutons d'Android (hors onglets), sinon le dernier bouton est caché.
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
      <View style={[styles.pageHeader, { paddingTop: top + 14 }]}>
        {goBack ? (
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.root))}
            style={styles.headerButton}
            accessibilityRole="button"
            accessibilityLabel="Retour"
          >
            <Ionicons name="chevron-back" size={24} color={COLORS.primary} />
            <Text style={styles.backText}>Retour</Text>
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
        contentContainerStyle={[
          styles.contentArea,
          { paddingBottom: inTabs ? floatingTabBarClearance(bottom) : 40 + bottom },
        ]}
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
  info: { background: '#EFF4FF', edge: '#C7D7FE', text: '#1E3A8A', glyph: 'information-circle' as IconName },
  warning: { background: '#F5F0FF', edge: '#DDD6FE', text: '#5B21B6', glyph: 'alert-circle' as IconName },
  success: { background: '#FFF7ED', edge: '#FED7AA', text: '#9A3412', glyph: 'checkmark-circle' as IconName },
  error: { background: '#FFF1F2', edge: '#FECDD3', text: '#881337', glyph: 'close-circle' as IconName },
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
    backgroundColor: COLORS.gray[50],
    paddingHorizontal: 20,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: { flexDirection: 'row', alignItems: 'center', marginLeft: -6, paddingVertical: 6, paddingRight: 8 },
  backText: { color: COLORS.primary, fontSize: 17 },
  title: { color: COLORS.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { color: COLORS.gray[600], fontSize: 14, marginTop: 3 },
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
  avatarText: { color: COLORS.ink, fontWeight: '700', fontSize: 15 },
  contentArea: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 130, width: '100%', maxWidth: 720, alignSelf: 'center' },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: COLORS.ink, letterSpacing: -0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%', gap: 6, padding: 14 },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileLabel: { fontSize: 12, color: COLORS.gray[600], fontWeight: '600', flex: 1 },
  tileValue: { fontSize: 21, fontWeight: '800', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  tileHint: { fontSize: 12, color: COLORS.gray[600] },
  row: { gap: 8, padding: 14 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  rowSubtitle: { fontSize: 13, color: COLORS.gray[600] },
  rowAmount: { fontSize: 15, fontWeight: '800', color: COLORS.ink, fontVariant: ['tabular-nums'] },
  decision: { flexDirection: 'row', gap: 10, marginTop: 4 },
  segments: {
    flexDirection: 'row',
    backgroundColor: '#EAE6E2',
    borderRadius: 12,
    padding: 3,
    gap: 3,
  },
  segment: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentSelected: {
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentText: { fontSize: 14, fontWeight: '600', color: COLORS.gray[600] },
  segmentTextSelected: { color: COLORS.ink },
  callout: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, borderWidth: 1 },
  calloutTitle: { fontSize: 14, fontWeight: '700' },
  calloutText: { fontSize: 14, lineHeight: 20 },
  calloutAction: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  etat: { alignItems: 'center', padding: 24, gap: 8 },
  statusText: { color: COLORS.gray[600], fontSize: 13 },
  blank: { alignItems: 'center', padding: 20, gap: 6 },
  blankText: { color: COLORS.gray[600], fontSize: 13, textAlign: 'center' },
  currencyCode: { color: COLORS.gray[600], fontWeight: '700', fontSize: 13 },
  fieldDisabled: { opacity: 0.45 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[200],
    gap: 12,
  },
  infoRowLabel: { color: COLORS.gray[600], fontSize: 14, flexShrink: 1 },
  infoRowValue: { color: COLORS.ink, fontSize: 14, fontWeight: '700', textAlign: 'right', flexShrink: 1, fontVariant: ['tabular-nums'] },
});
