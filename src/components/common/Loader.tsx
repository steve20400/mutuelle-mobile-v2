import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, Text, StyleSheet, Modal, Animated, type DimensionValue, type ViewStyle } from 'react-native';
import { create } from 'zustand';
import { COLORS } from '@/src/constants';

// ─── Store du loader global ───────────────────────────────────────────────────
interface LoaderState {
  isVisible: boolean;
  message?: string;
  show: (message?: string) => void;
  hide: () => void;
}

export const useLoaderStore = create<LoaderState>((set) => ({
  isVisible: false,
  message: undefined,
  show: (message) => set({ isVisible: true, message }),
  hide: () => set({ isVisible: false, message: undefined }),
}));

export function useLoader() {
  const { show, hide } = useLoaderStore();

  async function withLoader<T>(fn: () => Promise<T>, message?: string): Promise<T> {
    show(message);
    try {
      return await fn();
    } finally {
      hide();
    }
  }

  return { withLoader };
}

export function GlobalLoader() {
  const { isVisible, message } = useLoaderStore();

  return (
    <Modal visible={isVisible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          {message && <Text style={styles.message}>{message}</Text>}
        </View>
      </View>
    </Modal>
  );
}

export function InlineLoader({ message }: { message?: string }) {
  return (
    <View style={styles.inline}>
      <ActivityIndicator size="small" color={COLORS.primary} />
      {message && <Text style={styles.inlineMessage}>{message}</Text>}
    </View>
  );
}

// ─── Composants Skeleton (Chargement progressif) ──────────────────────────────
export function SkeletonLine({
  width = '100%',
  height = 16,
  borderRadius = 6,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width, height, borderRadius, opacity },
        style,
      ]}
    />
  );
}

export function SkeletonTuile() {
  return (
    <View style={styles.skeletonTuile}>
      <SkeletonLine width="65%" height={12} />
      <SkeletonLine width="85%" height={22} />
      <SkeletonLine width="45%" height={10} />
    </View>
  );
}

export function SkeletonLigne() {
  return (
    <View style={styles.skeletonLigne}>
      <View style={styles.skeletonLigneHaut}>
        <View style={{ flex: 1, gap: 6 }}>
          <SkeletonLine width="70%" height={14} />
          <SkeletonLine width="45%" height={11} />
        </View>
        <SkeletonLine width={75} height={16} />
      </View>
    </View>
  );
}

export function SkeletonGroupe({
  type = 'lignes',
  nombre = 3,
}: {
  type?: 'tuiles' | 'lignes';
  nombre?: number;
}) {
  const items = Array.from({ length: nombre });
  if (type === 'tuiles') {
    return (
      <View style={styles.skeletonGrille}>
        {items.map((_, i) => (
          <SkeletonTuile key={i} />
        ))}
      </View>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      {items.map((_, i) => (
        <SkeletonLigne key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(13, 31, 60, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 14,
    minWidth: 140,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  message: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  inline: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 8,
  },
  inlineMessage: {
    color: COLORS.gray[500],
    fontSize: 13,
  },
  skeleton: {
    backgroundColor: COLORS.gray[200],
  },
  skeletonGrille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  skeletonTuile: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  skeletonLigne: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  skeletonLigneHaut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});