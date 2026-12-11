import React, { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/src/constants';

export type TabIconName = React.ComponentProps<typeof Feather>['name'];

/**
 * Barre d'onglets flottante (maquette ENSPY) : une pastille posée au-dessus du contenu, onglet actif
 * sur fond orange pâle. Elle disparaît quand le clavier est ouvert pour ne jamais couvrir un champ.
 */
export function TabBar({
  state,
  descriptors,
  navigation,
  visible,
  icons,
}: BottomTabBarProps & { visible: string[]; icons: Record<string, TabIconName> }) {
  const { bottom } = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    const isOpen = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const closed = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      isOpen.remove();
      closed.remove();
    };
  }, []);

  if (keyboard) return null;

  return (
    <View pointerEvents="box-none" style={[styles.container, { bottom: Math.max(bottom, 10) + 6 }]}>
      <View style={styles.bar} accessibilityRole="tablist">
        {state.routes
          .filter((route) => visible.includes(route.name))
          .map((route) => {
            const active = state.routes[state.index]?.key === route.key;
            const { options } = descriptors[route.key];
            const label = options.title ?? route.name;
            const goTo = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigation.navigate(route.name);
            };
            return (
              <TouchableOpacity
                key={route.key}
                onPress={goTo}
                style={[styles.tab, active && styles.tabActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={label}
                activeOpacity={0.7}
              >
                <Feather name={icons[route.name] ?? 'circle'} size={21} color={active ? COLORS.primary : COLORS.gray[600]} />
                <Text style={[styles.label, { color: active ? COLORS.primary : COLORS.gray[600] }]} numberOfLines={1}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 16, right: 16 },
  bar: {
    height: 66,
    borderRadius: 33,
    backgroundColor: 'rgba(255,255,255,0.97)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 2,
    shadowColor: '#1C1917',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  tab: { flex: 1, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabActive: { backgroundColor: COLORS.primaryTint },
  label: { fontSize: 11, fontWeight: '600' },
});
