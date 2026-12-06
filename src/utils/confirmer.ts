import { Alert, Platform } from 'react-native';

interface OptionsConfirmation {
  titre: string;
  message: string;
  confirmer?: string;
  annuler?: string;
  destructif?: boolean;
}

/**
 * Boîte de confirmation qui fonctionne aussi sur navigateur
 * (Alert.alert ne fait rien sur React Native Web).
 */
export function confirmer({
  titre,
  message,
  confirmer: libelleConfirmer = 'Confirmer',
  annuler = 'Annuler',
  destructif = false,
}: OptionsConfirmation): Promise<boolean> {
  if (Platform.OS === 'web') {
    const fenetre = globalThis as unknown as { confirm?: (texte: string) => boolean };
    return Promise.resolve(fenetre.confirm ? fenetre.confirm(`${titre}\n\n${message}`) : true);
  }
  return new Promise((resoudre) => {
    Alert.alert(
      titre,
      message,
      [
        { text: annuler, style: 'cancel', onPress: () => resoudre(false) },
        {
          text: libelleConfirmer,
          style: destructif ? 'destructive' : 'default',
          onPress: () => resoudre(true),
        },
      ],
      { cancelable: true, onDismiss: () => resoudre(false) }
    );
  });
}
