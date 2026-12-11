# Mutuelle ENSPY — application mobile (v2)

Application Expo / React Native de la mutuelle, branchée sur le back-end
[`mutuelle-back-v2`](https://github.com/steve20400/mutuelle-back-v2) (Spring Boot,
routes en français sous `/api`). La version 2.0.0 est une refonte : l'ancienne
application (v1.0.0) appelait un autre back-end, au modèle différent (sessions,
bilans), dont il ne restait aucune route compatible.

## Installation en une commande

```bash
./scripts/install.sh              # Linux, macOS (Node.js 20.19 ou plus récent)
scripts\install.bat               # Windows (double-clic possible)
./scripts/install.sh --docker     # sans Node.js : Expo tourne dans Docker
```

Le script vérifie Node.js, installe les dépendances exactes de `package-lock.json`
(`npm ci` ; elles ne sont jamais stockées dans le dépôt), crée `.env`, relie l'application
au back-end local s'il tourne sur ce PC (sinon au serveur en ligne), choisit un port libre
pour Expo, puis démarre Expo : scanner le QR code avec **Expo Go**, téléphone et PC sur le
même Wi-Fi. Pour un environnement complet hors ligne, lancer d'abord l'installateur du
dépôt back-end (MySQL, API et données de test fictives dans Docker).

Comptes de test du back-end local : voir le README du back-end (mot de passe `Test2026!`).

## Deux connexions, cinq rôles

| Connexion | Rôle | Onglets |
|---|---|---|
| Membre (courriel) | Membre | Accueil · Versements · Emprunts · Aides et retraits |
| Bureau (identifiant du poste) | Secrétaire général | Accueil · Membres · Sorties · Emprunts · Gestion |
| | Trésorier | Accueil · Membres · Versements · Sorties · Emprunts |
| | Président, commissaire aux comptes | Accueil · Membres · Versements · Sorties · Emprunts (consultation) |

Le compte (identité, mot de passe, code PIN, déconnexion) s'ouvre depuis l'avatar en haut à droite.

**Parcours d'un nouveau membre** : le SG l'enregistre (mot de passe provisoire
`MonMot2Passe!`) → première connexion, le membre choisit son mot de passe → il
déclare le paiement de son inscription → le trésorier valide → accès complet.

**Circuit de l'argent** : tout versement (épargne, solidarité, inscription,
remboursement) est déclaré par le membre puis validé par le trésorier. Toute
sortie (aide, retrait, emprunt) est examinée par le SG puis payée par le
trésorier ; pour une aide ou un retrait, le membre confirme ensuite la réception.

## Deux versions à l'issue de la phase 1

- `main` : le design actuel (bleu nuit), application « Mutuelle ENSPY ».
- `phase1/version2` : le design aux couleurs de l'ENSPY (orange) des maquettes, application
  « Mutuelle ENSPY v2 » (identifiant Android `cm.enspy.mutuelle.v2`) : elle s'installe à côté de la
  première. Même back-end, même base de données ; seule l'interface change.

## Organisation du code

```
app/                      écrans (expo-router)
  (auth)/                 connexion membre/bureau, code PIN
  (member)/               activation, inscription, puis onglets du membre (tabs/)
  (board)/                onglets du bureau filtrés par rôle, fiche membre, nouveau membre
  account.tsx             compte, commun aux deux connexions
src/navigation/routes.ts  table des écrans : seul endroit où leurs chemins sont écrits
src/api/routes.ts         routes du serveur appelées par l'application
src/api/services.ts       une fonction par route du serveur
src/api/client.ts         client HTTP : choix de l'adresse, jeton, renouvellement, erreurs
src/config/               réglages lus dans les fichiers .env
src/hooks/useData.ts      lectures et actions (TanStack Query)
src/store/authStore.ts    session : type de compte, membre, poste, verrouillage
src/components/kit.tsx    briques d'écran (en-tête, tuiles, listes, encarts, segments)
src/utils/labels.ts       libellés et couleurs des statuts
src/components/common/ServerSetting.tsx   choix de l'adresse du serveur à la connexion
plugins/                  réglage Android (adresses http:// autorisées pour la démonstration)
```

**Langue de développement : l'anglais.** Fonctions, composants, variables, fichiers et dossiers
de code sont nommés en anglais. Restent en français : les textes affichés, les commentaires, et
les noms imposés par le serveur (routes, champs JSON comme `couriel` ou `detteSolidarite`,
valeurs comme `'epargne'` ou `'en_attente'`), que l'application doit reprendre tels quels.

## Configuration

Aucune adresse n'est écrite dans le code : elles sont dans les fichiers d'environnement,
lus par Expo **à la compilation** (seules les variables `EXPO_PUBLIC_*` entrent dans l'application).

| Fichier | Rôle | Versionné |
|---|---|---|
| `.env.example` | modèle commenté de toutes les variables | oui |
| `.env.production` | serveur en ligne, pour l'APK, la version Windows et la CI | oui (aucun secret) |
| `.env` | poste du développeur, créé par l'installateur | non |

`EXPO_PUBLIC_API_URLS` accepte plusieurs adresses séparées par des virgules : elles sont
essayées dans l'ordre et la première qui répond est retenue (utile quand le back-end local
s'est replié sur un autre port). Le serveur de développement Expo choisit de même le premier
port libre de `EXPO_PORTS`. L'adresse utilisée s'affiche dans l'écran **Compte**.

Les jetons JWT renvoyés à la connexion sont envoyés à chaque requête et renouvelés par
`POST /api/auth/refresh`, ce qui permet d'activer `SECURITE_JWT_OBLIGATOIRE` côté back-end
sans modifier l'application.

## Routes

- **Écrans** : `src/navigation/routes.ts` (objet `ROUTES`, rangé par espace : entrée,
  authentification, membre, bureau). Les écrans, redirections et boutons de navigation ne
  contiennent aucun chemin écrit en dur.
- **Serveur** : `src/api/routes.ts` (objet `ROUTES_API`), repris par `src/api/services.ts`.

## Dépendances

Liste complète avec les versions exactes installées : [`DEPENDANCES.md`](DEPENDANCES.md).

## Intégration continue

- `verify.yml` : à chaque poussée, installation par `scripts/install.sh`, tests
  unitaires, types TypeScript, ESLint, assemblage du bundle Android (avec contrôle de
  l'adresse reprise de `.env.production`), et démarrage d'Expo dans Docker.
- `build-apk.yml` : APK Android en artefact, sur `main`, les branches `refonte/*`
  et chaque étiquette `v*`.

- `build-windows.yml` : version Windows (installateur et version portable `.exe`), sur `main`
  et chaque étiquette `v*`. C'est l'export web de l'application dans une fenêtre Electron
  (`desktop/main.js`) : le même code, sans application à part. Les exécutables ne sont pas
  signés : au premier lancement, Windows SmartScreen affiche « Windows a protégé votre
  ordinateur » ; cliquer sur « Informations complémentaires », puis « Exécuter quand même ».

Rien n'est compilé en local : il suffit de pousser, puis de récupérer l'APK dans
l'onglet Actions.

## Versions

Numérotation `MAJEUR.MINEUR.CORRECTIF`. Une branche courte par évolution,
fusionnée dans `main` avec `--no-ff`, puis étiquetée.

- `v1.0.0` : application du cours, branchée sur l'ancien back-end.
- `v2.0.0` : refonte sur `mutuelle-back-v2`.
- `v2.1.0`, `v2.2.0` : corrections de la phase 1, version Windows.
- `v2.3.0` : configuration par fichiers `.env`, tables de routes, installateur, environnement
  Docker, dépendances inutilisées retirées.
- `v2.4.0` : identifiants du code en anglais ; choix de l'adresse du serveur depuis l'écran de
  connexion (lien « Changer » sous le formulaire), pour relier l'APK à l'ordinateur de
  démonstration (`http://IP_DU_PC:8080`) sans recompiler.

La branche `phase1/version2` porte la même application aux couleurs de l'ENSPY.
