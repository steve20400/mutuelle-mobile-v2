import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

const SOURCES = {
  couleur: require('@/assets/images/logo.png'),
  blanc: require('@/assets/images/logo-blanc.png'),
  sombre: require('@/assets/images/logo-sombre.png'),
};

/**
 * Symbole de la mutuelle : trois arcs, un par caisse (inscription, solidarité, épargne),
 * autour d'un point, le membre. « blanc » sur fond orange, « sombre » sur fond brun foncé.
 */
export function Logo({
  taille = 72,
  variante = 'couleur',
  style,
}: {
  taille?: number;
  variante?: keyof typeof SOURCES;
  style?: StyleProp<ImageStyle>;
}) {
  return (
    <Image
      source={SOURCES[variante]}
      style={[{ width: taille, height: taille }, style]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Logo de la Mutuelle ENSPY"
    />
  );
}
