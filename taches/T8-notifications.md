# T8 — Notifications : centre, sons, rappels

> **Côté serveur : fait** (back-end 1.13.0, en production). **Côté application : à faire.**
> Branche : `feat/notifications`, à partir de `main` — tâche du chef de groupe.
> Taille : grande — c'est la plus grosse des fiches côté application.
> Gagne à passer après [T1](T1-messages-et-langage.md) et [T2](T2-version-anglaise.md).

## 1. Ce qui existait, et pourquoi ça ne servait à rien

Le serveur « notifiait » déjà : il écrivait dans ses propres journaux
`[NOTIFICATION - TRESORIER] Nouveau versement…`. **Personne ne les a jamais lues.** Un
trésorier devait ouvrir l'application et deviner qu'une demande l'attendait.

## 2. Ce que le serveur fait maintenant

Il **enregistre** chaque notification, la rend consultable, et sait l'envoyer sur les
téléphones. Huit événements sont branchés :

| Type | Qui le reçoit | Quand |
|---|---|---|
| `DEMANDE_RECUE` | trésorier (versements), secrétaire général (sorties) | une demande arrive |
| `DEMANDE_ACCEPTEE` / `DEMANDE_REFUSEE` | le membre | sa demande est traitée |
| `PRET_ACCORDE` | le membre | l'emprunt est accordé |
| `ECHEANCE_PRET` / `ECHEANCE_SOLIDARITE` | le membre | J-7, J-3, J-1 et le jour même |
| `NOUVEL_APPAREIL` | le membre | connexion depuis un téléphone jamais vu |
| `COMPTE_VERROUILLE` | le membre | cinq mots de passe faux (fiche T7) |

### Les routes

| | |
|---|---|
| `POST /api/notifications/devices` | `{ "jeton": "...", "plateforme": "android", "langue": "fr" }` — **à chaque connexion** |
| `DELETE /api/notifications/devices/{jeton}` | à la déconnexion |
| `GET /api/notifications?page=0&taille=20` | `{ total, nonLues, notifications: [{ id, type, titre, corps, route, dateCreation, lue }] }` |
| `POST /api/notifications/{id}/read` | marquer lue |
| `GET` / `PUT /api/notifications/preferences` | un réglage par type : `push`, `courriel`, `son` |

**Aucune ne prend d'identifiant de compte** : elles portent sur le compte du jeton. On ne
peut donc pas lire les notifications de quelqu'un d'autre — c'est vérifié automatiquement.

Trois choses à savoir, qui vous évitent des surprises :

1. **Le texte n'est pas enregistré**, seulement le type et ses valeurs. Le serveur compose
   `titre` et `corps` **à la lecture**, dans la langue de votre en-tête `Accept-Language`.
   Une notification de l'an dernier s'affiche donc dans la langue choisie aujourd'hui.
2. **`route`** dit quel écran ouvrir quand on appuie dessus. Il est aussi dans les données
   de la notification push (`data.route`).
3. **Un poste du bureau n'a pas de téléphone à lui.** Le serveur envoie aux appareils du
   poste *et* à ceux du membre qui l'occupe. Enregistrez donc le jeton à chaque connexion,
   sur le compte avec lequel on vient de se connecter.

> **Rien ne part encore sur les téléphones** : aucune clé Firebase n'est configurée, et les
> envois sont seulement consignés dans les journaux. **Tout le reste fonctionne** — c'est
> voulu, pour que vous puissiez écrire et essayer l'application avant que le projet Firebase
> n'existe. Le centre de notifications, lui, se remplit déjà pour de bon.

## 3. Le travail

### 3.1 S'enregistrer

```bash
npx expo install expo-notifications expo-device
```

Au démarrage **connecté** : demander l'autorisation (Android 13 et plus l'exigent), créer
les canaux, récupérer le jeton natif par `Notifications.getDevicePushTokenAsync()` et
l'envoyer à `POST /devices`. À la déconnexion, appeler `DELETE /devices/{jeton}`.

### 3.2 Les sons

Trois ou quatre sons courts dans `assets/sounds/`, déclarés dans le plugin
`expo-notifications` de `app.json`. **Un canal Android par son** —
`mutuelle-default`, `mutuelle-bell`, `mutuelle-drum`, `mutuelle-silent` — en importance
`MAX`. Ce sont exactement les quatre valeurs que le serveur accepte pour le champ `son`.

> **Le son d'un canal Android ne se change plus après sa création.** Changer de son revient
> donc à changer de canal, et c'est pour cela qu'il y en a un par son. Si vous essayez de
> modifier un canal existant, Android vous ignorera sans rien dire.

### 3.3 L'écran « Notifications » dans « Mon compte »

Choix du son (**qu'on écoute avant de valider**), activation par type, et un bouton
« Réglages du téléphone » (`Linking.openSettings()`) — une autorisation refusée ne se
rattrape que là.

### 3.4 Le centre de notifications

Une cloche avec pastille dans l'en-tête, alimentée par `nonLues`. L'appui sur une
notification la marque lue et ouvre `route`.

### 3.5 Les rappels personnels

Depuis un prêt ou la solidarité, un bouton « Me le rappeler » qui programme une
notification **locale** (`Notifications.scheduleNotificationAsync`). Elle fonctionne sans
réseau, contrairement à celles du serveur.

## 4. C'est fini quand

Sur un **téléphone réel**, application fermée et écran éteint :

- [ ] Une demande validée par le trésorier fait sonner le téléphone avec le son choisi.
- [ ] L'appui ouvre la bonne page.
- [ ] Un rappel J-1 d'emprunt arrive à 8 h.
- [ ] La cloche affiche le bon nombre de non lues, et il diminue à la lecture.
- [ ] Changer de son dans « Mon compte » change réellement le son entendu.
- [ ] Se déconnecter arrête les notifications sur ce téléphone.

## 5. Ce qu'il faut demander à Steve

Les notifications ne partiront pas tant qu'un **projet Firebase** n'existe pas :

1. Créer le projet, y déclarer l'application Android avec le **même `package` que
   `app.json`**, récupérer `google-services.json`.
2. Ce fichier ne va **pas** dans le dépôt, qui est public : il ira dans un secret GitHub,
   recréé par le workflow avant l'assemblage de l'APK. Déclarer
   `"android": { "googleServicesFile": "./google-services.json" }` dans `app.json`.
3. Générer une clé de compte de service et la donner au serveur
   (`PUSH_CREDENTIALS_JSON` chez l'hébergeur).

Faites le reste sans attendre : le centre de notifications, les préférences et
l'enregistrement des téléphones fonctionnent déjà.

## 6. Référence

`docs/ROUTES-API.md` et `docs/ERREURS-API.md`. Les textes des notifications sont dans
`i18n/messages.properties` du dépôt back-end, sous `notification.<TYPE>.titre` et
`.corps` — c'est là qu'on les reformule, pas dans l'application.
