import { Alert, Platform } from 'react-native';

interface ConfirmOptions {
  title: string;
  message: string;
  askConfirmation?: string;
  cancel?: string;
  destructive?: boolean;
}

/**
 * Boîte de confirmation qui fonctionne aussi sur navigateur
 * (Alert.alert ne fait rien sur React Native Web).
 */
export function askConfirmation({
  title,
  message,
  askConfirmation: confirmLabel = 'Confirmer',
  cancel = 'Annuler',
  destructive = false,
}: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    const timeWindow = globalThis as unknown as { confirm?: (text: string) => boolean };
    return Promise.resolve(timeWindow.confirm ? timeWindow.confirm(`${title}\n\n${message}`) : true);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancel, style: 'cancel', onPress: () => resolve(false) },
        {
          text: confirmLabel,
          style: destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
