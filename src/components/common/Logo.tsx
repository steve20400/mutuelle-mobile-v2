import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

const SOURCES = {
  color: require('@/assets/images/logo.png'),
  white: require('@/assets/images/logo-blanc.png'),
  dark: require('@/assets/images/logo-sombre.png'),
};

/**
 * Symbole de la mutuelle : trois arcs, un par caisse (inscription, solidarité, épargne),
 * autour d'un point, le membre. « blanc » sur fond orange, « sombre » sur fond brun foncé.
 */
export function Logo({
  size = 72,
  variant = 'color',
  style,
}: {
  size?: number;
  variant?: keyof typeof SOURCES;
  style?: StyleProp<ImageStyle>;
}) {
  return (
    <Image
      source={SOURCES[variant]}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Logo de la Mutuelle ENSPY"
    />
  );
}
