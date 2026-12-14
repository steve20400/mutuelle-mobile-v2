#ENSPY Mutual Aid — Mobile Application (v2)

Expo / React Native mobile application for the ENSPY Mutual Aid Association, connected to the "mutuelle-back-v2" backend (Spring Boot, French API routes under "/api").

Version "2.0.0" is a complete redesign. The previous application ("v1.0.0") used a different backend with a different data model (sessions, reports), and none of its API routes were compatible with the new backend.

One-command installation

./scripts/install.sh              # Linux, macOS (Node.js 20.19 or later)
scripts\install.bat                # Windows (double-click supported)
./scripts/install.sh --docker      # Without Node.js: run Expo in Docker

The installation script:

- Checks the installed Node.js version.
- Installs the exact dependencies listed in "package-lock.json" using "npm ci" (dependencies are never stored in the repository).
- Creates the ".env" file.
- Connects the application to the local backend if it is running on the same computer; otherwise, it uses the online server.
- Selects an available port for Expo.
- Starts Expo so you can scan the QR code with Expo Go. Your phone and computer must be connected to the same Wi-Fi network.

For a fully offline development environment, first run the backend repository's installer (MySQL, API, and fictional test data running in Docker).

Local backend test accounts: See the backend README. Default test password: "Test2026!".

Two login methods, five roles

Login method| Role| Available tabs
Member (email address)| Member| Home · Contributions · Loans · Assistance and Withdrawals
Office (office identifier)| General Secretary| Home · Members · Expenses · Loans · Management
Office (office identifier)| Treasurer| Home · Members · Contributions · Expenses · Loans
Office (office identifier)| President| Home · Members · Contributions · Expenses · Loans (read-only)
Office (office identifier)| Auditor| Home · Members · Contributions · Expenses · Loans (read-only)

The account section (personal information, password, PIN code, and logout) is accessible through the avatar in the top-right corner.

New member registration process

1. The General Secretary registers the new member and assigns a temporary password: "MonMot2Passe!".
2. During the first login, the member chooses a new password.
3. The member declares their registration fee payment.
4. The Treasurer validates the payment.
5. The member gains full access to the application.

Financial transaction workflow

Incoming payments: Every payment (savings, solidarity contributions, registration fees, and loan repayments) is declared by the member and then validated by the Treasurer.

Outgoing payments: Every expense or withdrawal (financial assistance, savings withdrawal, or loan) is reviewed by the General Secretary and then paid by the Treasurer.

For financial assistance and withdrawals, the member must subsequently confirm receipt of the funds.

Project structure

app/                      Screens (Expo Router)
  (auth)/                 Member/office login and PIN code
  (member)/               Member activation, registration, and tabs/
  (board)/                Office tabs filtered by role, member profile, new member
  account.tsx             Account screen shared by both login methods

src/navigation/routes.ts  Screen routes: the only place where screen paths are defined
src/api/routes.ts         Backend API routes called by the application
src/api/services.ts       One function per backend API route
src/api/client.ts         HTTP client: server selection, token management,
                          token refresh, and error handling
src/config/               Configuration loaded from .env files
src/hooks/useData.ts      Data fetching and actions (TanStack Query)
src/store/authStore.ts    Session state: account type, member, office, locking
src/components/kit.tsx    Reusable UI components (headers, tiles, lists,
                          panels, segmented controls)
src/utils/labels.ts       Status labels and colors
src/components/common/ServerSetting.tsx
                          Server address selection at login

plugins/                  Android configuration (HTTP addresses allowed for demonstration)

Development language

The development language is English.

Functions, components, variables, files, and folders must use English names.

The following remain in French:

- Text displayed to users.
- Comments.
- Names imposed by the backend, including API routes and JSON fields such as "couriel" or "detteSolidarite".
- Backend-defined values such as "'epargne'" and "'en_attente'".

The application must use backend-defined names and values exactly as provided.

Configuration

No server address is hardcoded in the application source code. All addresses are defined in environment files and loaded by Expo at build time. Only "EXPO_PUBLIC_*" variables are exposed to the application.

File| Purpose| Tracked in Git
".env.example"| Documented template containing all environment variables| Yes
".env.production"| Online server configuration for the APK, Windows version, and CI| Yes (contains no secrets)
".env"| Developer's local configuration, generated by the installer| No

"EXPO_PUBLIC_API_URLS" accepts multiple comma-separated server addresses. They are tested in order, and the first responding address is selected. This is useful when the local backend switches to another port.

The Expo development server similarly selects the first available port from "EXPO_PORTS".

The currently selected server address is displayed on the Account screen.

JWT authentication

JWT tokens returned during login are included in every API request.

Tokens are refreshed through:

POST /api/auth/refresh

This allows "SECURITE_JWT_OBLIGATOIRE" to be enabled on the backend without requiring any changes to the mobile application.

Routes

Application screens

Defined in:

src/navigation/routes.ts

The "ROUTES" object organizes screen paths by application area:

- Entry
- Authentication
- Member
- Office

Screens, redirects, and navigation buttons must never contain hardcoded paths.

Backend API routes

Defined in:

src/api/routes.ts

The "ROUTES_API" object centralizes backend API routes and is used by:

src/api/services.ts

Dependencies

The complete list of dependencies, including their exact installed versions, is available in:

DEPENDANCES.md

Continuous Integration (CI)

"verify.yml"

Runs on every push and performs the following checks:

- Installation using "scripts/install.sh".
- Unit tests.
- TypeScript type checking.
- ESLint code quality checks.
- Android bundle generation.
- Verification that the API address from ".env.production" is correctly included.
- Expo startup inside Docker.

"build-apk.yml"

Builds the Android APK as a GitHub Actions artifact.

Triggered on:

- Pushes to "main".
- Pushes to branches matching "refonte/*".
- Every Git tag matching "v*".

"build-windows.yml"

Builds the Windows application in two formats:

- Windows installer.
- Portable ".exe" version.

Triggered on:

- Pushes to "main".
- Every Git tag matching "v*".

The Windows application is the web export of the same application, displayed inside an Electron window ("desktop/main.js"). No separate application codebase is required.

Important: The Windows executables are not digitally signed. On first launch, Windows SmartScreen may display:

"Windows protected your PC."

To continue:

1. Click More info.
2. Click Run anyway.

Build process

Nothing needs to be compiled locally.

Simply push your changes to GitHub, then download the generated APK from the repository's Actions tab.

Versioning

The project follows Semantic Versioning:

MAJOR.MINOR.PATCH

A short-lived branch is created for each improvement, then merged into "main" using "--no-ff" before creating a version tag.

Version history

Version| Changes
"v1.0.0"| Original course application connected to the previous backend.
"v2.0.0"| Complete redesign using "mutuelle-back-v2".
"v2.1.0"| Phase 1 fixes.
"v2.2.0"| Additional Phase 1 fixes and Windows application support.
"v2.3.0"| Environment file configuration, centralized route tables, installation script, Docker environment, and removal of unused dependencies.
"v2.4.0"| English code identifiers and server address selection directly from the login screen.

Version 2.4.0 — Server selection

The application now allows users to change the server address directly from the login screen using the "Change" link below the login form.

This makes it possible to connect the APK to a demonstration computer without rebuilding the application.

Example:

http://IP_OF_PC:8080

The "phase1/version2" branch contains the same application adapted to ENSPY branding and colors.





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
