# Dépendances de l'application mobile — version 2.3.0

Versions **exactes installées**, relevées dans `package-lock.json` (verrouillage de npm ;
943 paquets au total, transitifs compris). `package.json` donne les plages autorisées ;
`npm ci` installe exactement les versions du verrouillage. Aucune dépendance n'est stockée
dans le dépôt (`node_modules/` est ignoré) : l'installateur les télécharge.

## 1. Outils nécessaires

| Outil | Version | Rôle | Obligatoire ? |
|---|---|---|---|
| Node.js | 20.19 ou plus récent (`.nvmrc` : 20) | exécuter Expo et npm | oui, sauf mode Docker |
| npm | fourni avec Node.js (10 ou plus récent) | installer les dépendances | oui, sauf mode Docker |
| Expo Go (téléphone) | compatible SDK 54 | ouvrir l'application en développement | pour tester sur téléphone |
| Docker | 24 ou plus récent | mode `installer.sh --docker` | non |

## 2. Image Docker de développement

| Image | Étiquette | Rôle |
|---|---|---|
| `node` | `20.19-slim` | base de l'image du serveur Expo (`Dockerfile`) |
| `mutuelle-mobile-dev` | `2.3.0` | serveur Expo construit par `docker compose build` |

## 3. Bibliothèques de l'application (`dependencies`)

| Paquet | Plage (`package.json`) | Version installée | Rôle |
|---|---|---|---|
| `@expo/vector-icons` | `^15.0.3` | **15.1.1** | icônes (Feather, Ionicons) |
| `@react-navigation/bottom-tabs` | `^7.4.0` | **7.15.9** | barre d'onglets (utilisée par expo-router) |
| `@react-navigation/elements` | `^2.6.3` | **2.9.14** | éléments de navigation (utilisé par expo-router) |
| `@react-navigation/native` | `^7.1.8` | **7.2.2** | socle de navigation (utilisé par expo-router) |
| `@tanstack/react-query` | `^5.99.0` | **5.99.0** | lecture des données du serveur, cache, rafraîchissement |
| `expo` | `~54.0.33` | **54.0.33** | socle Expo SDK 54 |
| `expo-constants` | `~18.0.13` | **18.0.13** | version de l'application affichée dans Compte |
| `expo-file-system` | `~19.0.21` | **19.0.21** | module de fichiers, dépendance du socle `expo` |
| `expo-font` | `~14.0.11` | **14.0.11** | polices (exigé par les icônes) |
| `expo-linking` | `~8.0.11` | **8.0.11** | liens profonds (exigé par expo-router) |
| `expo-router` | `~6.0.23` | **6.0.23** | navigation par fichiers (dossier app/) |
| `expo-secure-store` | `~15.0.8` | **15.0.8** | stockage chiffré des jetons et du code PIN |
| `expo-splash-screen` | `~31.0.13` | **31.0.13** | écran de démarrage |
| `expo-status-bar` | `~3.0.9` | **3.0.9** | barre d'état |
| `expo-system-ui` | `~6.0.9` | **6.0.9** | thème système Android |
| `react` | `19.1.0` | **19.1.0** | bibliothèque d'interface |
| `react-dom` | `19.1.0` | **19.1.0** | rendu web (version Windows) |
| `react-native` | `0.81.5` | **0.81.5** | framework mobile |
| `react-native-gesture-handler` | `~2.28.0` | **2.28.0** | gestes (exigé par la navigation) |
| `react-native-reanimated` | `~4.1.1` | **4.1.7** | animations (exigé par la navigation) |
| `react-native-safe-area-context` | `~5.6.0` | **5.6.2** | marges des encoches et barres système |
| `react-native-screens` | `~4.16.0` | **4.16.0** | écrans natifs (exigé par la navigation) |
| `react-native-web` | `~0.21.0` | **0.21.2** | rendu web (version Windows) |
| `react-native-worklets` | `0.5.1` | **0.5.1** | moteur de Reanimated 4 |
| `zustand` | `^5.0.12` | **5.0.12** | état global : session, réseau, notifications |

## 4. Outils de développement (`devDependencies`)

| Paquet | Plage | Version installée | Rôle |
|---|---|---|---|
| `@types/react` | `~19.1.0` | **19.1.17** | types TypeScript de React |
| `eslint` | `^9.25.0` | **9.39.4** | analyse statique du code |
| `eslint-config-expo` | `~10.0.0` | **10.0.0** | règles ESLint d'Expo |
| `typescript` | `~5.9.2` | **5.9.3** | compilateur TypeScript (vérification des types) |

## 5. Version Windows (`desktop/package.json`)

Installées uniquement par le workflow `build-windows.yml`, sur les serveurs de GitHub.

| Paquet | Plage | Rôle |
|---|---|---|
| `electron` | `^33.2.0` | fenêtre Windows qui affiche l'application |
| `electron-builder` | `^25.1.8` | installateur et version portable `.exe` |

## 6. Intégration continue (GitHub Actions)

| Action | Version | Utilisée par |
|---|---|---|
| `actions/checkout` | v4 | tous les workflows |
| `actions/setup-node` | v4 (Node 20) | tous les workflows |
| `actions/setup-java` | v4 (Temurin 17) | `build-apk.yml` (compilation Android) |
| `actions/upload-artifact` | v4 | `build-apk.yml`, `build-windows.yml` |

## 7. Dépendances retirées en 2.3.0

Déclarées mais jamais utilisées par le code (restes de modèles de projet), elles alourdissaient
l'installation et l'APK : `@google/generative-ai`, `socket.io-client`, `react-hook-form`,
`@hookform/resolvers`, `zod`, `jwt-decode`, `nativewind`, `tailwindcss`, `react-native-picker-select`,
`@react-native-picker/picker`, `@react-native-async-storage/async-storage`, `expo-image`,
`expo-image-picker`, `expo-sharing`, `expo-symbols`, `expo-haptics`, `expo-web-browser`,
`expo-notifications`.

Arbre complet : `npm ls --all` (après installation).
