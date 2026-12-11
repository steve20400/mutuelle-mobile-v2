import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

const SOURCES = {
  color: require('@/assets/images/logo.png'),
  white: require('@/assets/images/logo-blanc.png'),
};

/**
 * Symbole de la mutuelle : trois arcs, un par caisse (inscription, solidarité, épargne),
 * autour d'un point, le membre. « white » pour les fonds foncés.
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
