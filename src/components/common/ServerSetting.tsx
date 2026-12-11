import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button, Input } from '@/src/components/ui';
import { COLORS } from '@/src/constants';
import {
  activeServerUrl,
  checkServer,
  customServerUrl,
  normalizeServerUrl,
  setCustomServerUrl,
} from '@/src/api/client';
import { useToast } from '@/src/store/toastStore';

/**
 * Choix de l'adresse du serveur, sous le formulaire de connexion.
 *
 * Sert à relier l'application installée sur un téléphone à l'environnement qui tourne sur
 * l'ordinateur de démonstration (même Wi-Fi), sans recompiler l'APK. L'adresse est vérifiée
 * (sonde /api/hello) avant d'être enregistrée ; « Serveur par défaut » revient aux adresses
 * des fichiers .env.
 */
export function ServerSetting() {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [entry, setEntry] = useState(customServerUrl() ?? '');
  const [checking, setChecking] = useState(false);
  const [errorText, setErrorText] = useState<string>();
  const [, refresh] = useState(0);

  const host = activeServerUrl().replace(/^https?:\/\//, '');

  async function applyEntry() {
    if (!entry.trim()) {
      setErrorText('Saisissez une adresse, par exemple 192.168.1.20:8080.');
      return;
    }
    const url = normalizeServerUrl(entry);
    setChecking(true);
    setErrorText(undefined);
    const reachable = await checkServer(url);
    setChecking(false);
    if (!reachable) {
      setErrorText("Aucun serveur Mutuelle ne répond à cette adresse. Vérifiez qu'il est démarré et que le téléphone est sur le même Wi-Fi.");
      return;
    }
    await setCustomServerUrl(url);
    toast.success(`Serveur enregistré : ${url}`);
    setEditing(false);
    refresh((n) => n + 1);
  }

  async function resetToDefault() {
    await setCustomServerUrl(null);
    setEntry('');
    setErrorText(undefined);
    setEditing(false);
    toast.info('Retour au serveur par défaut.');
    refresh((n) => n + 1);
  }

  if (!editing) {
    return (
      <View style={styles.row}>
        <Text style={styles.text} numberOfLines={1}>
          Serveur : {host}
          {customServerUrl() ? ' (choisi)' : ''}
        </Text>
        <TouchableOpacity onPress={() => setEditing(true)} accessibilityRole="button" accessibilityLabel="Changer de serveur">
          <Text style={styles.link}>Changer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.panel}>
      <Input
        label="Adresse du serveur"
        placeholder="192.168.1.20:8080"
        value={entry}
        onChangeText={setEntry}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        error={errorText}
        hint="Adresse affichée par le script d'installation de l'ordinateur de démonstration."
      />
      <Button label="Vérifier et utiliser" onPress={() => void applyEntry()} isLoading={checking} />
      <View style={styles.actions}>
        <Button label="Serveur par défaut" variant="secondary" size="sm" onPress={() => void resetToDefault()} style={{ flex: 1 }} />
        <Button label="Annuler" variant="ghost" size="sm" onPress={() => setEditing(false)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  text: { fontSize: 12, color: COLORS.gray[500], flexShrink: 1 },
  link: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  panel: { gap: 10, padding: 12, borderRadius: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.gray[200] },
  actions: { flexDirection: 'row', gap: 8 },
});
