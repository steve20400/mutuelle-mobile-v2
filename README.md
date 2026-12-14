#ENSPY Mutual Aid — Mobile Application (v2)

Expo / React Native mobile application for the Mutual Aid Association, connected to the "mutuelle-back-v2" backend (Spring Boot, French routes under "/api"). Version "2.0.0" is a complete redesign: the previous application ("v1.0.0") used a different backend with a different data model (sessions, reports), and none of its routes were compatible.

##One-command installation

./scripts/install.sh              # Linux, macOS (Node.js 20.19 or later)
scripts\install.bat                # Windows (double-click supported)
./scripts/install.sh --docker      # Without Node.js: Expo runs in Docker

The script checks Node.js, installs the exact dependencies from "package-lock.json" using "npm ci" (they are never stored in the repository), creates ".env", connects the application to the local backend if it is running on this PC (otherwise to the online server), selects an available port for Expo, then starts Expo: scan the QR code with Expo Go, with your phone and PC connected to the same Wi-Fi network. For a fully offline environment, first run the backend repository installer (MySQL, API, and fictional test data in Docker).

Local backend test accounts: see the backend README (password "Test2026!").

Two login methods, five roles

Login| Role| Tabs
Member (email address)| Member| Home · Contributions · Loans · Assistance and Withdrawals
Office (office identifier)| General Secretary| Home · Members · Expenses · Loans · Management
Treasurer| Treasurer| Home · Members · Contributions · Expenses · Loans
President, Auditor| President, Auditor| Home · Members · Contributions · Expenses · Loans (read-only)

The account (personal information, password, PIN code, logout) is accessible from the avatar in the top-right corner.

New member registration process: the General Secretary registers the member (temporary password "MonMot2Passe!") → first login, the member chooses their password → the member declares their registration fee payment → the Treasurer validates it → full access is granted.

Financial workflow: every payment (savings, solidarity contributions, registration fees, loan repayments) is declared by the member and validated by the Treasurer. Every outgoing payment (assistance, withdrawal, loan) is reviewed by the General Secretary and then paid by the Treasurer; for assistance or withdrawals, the member subsequently confirms receipt.

Code organization

app/                      Screens (Expo Router)
  (auth)/                 Member/office login, PIN code
  (member)/               Activation, registration, then member tabs (tabs/)
  (board)/                Office tabs filtered by role, member profile, new member
  account.tsx             Account, shared by both login methods

src/navigation/routes.ts  Screen route table: the only place where paths are defined
src/api/routes.ts         Backend routes called by the application
src/api/services.ts       One function per backend route
src/api/client.ts         HTTP client: address selection, token, refresh, errors
src/config/               Settings loaded from .env files
src/hooks/useData.ts      Data fetching and actions (TanStack Query)
src/store/authStore.ts    Session: account type, member, office, locking
src/components/kit.tsx    UI building blocks (header, tiles, lists, panels, segments)
src/utils/labels.ts       Status labels and colors
src/components/common/ServerSetting.tsx
                          Server address selection at login
plugins/                  Android settings (HTTP addresses allowed for demonstration)

Development language: English. Functions, components, variables, files, and code folders are named in English. The following remain in French: displayed text, comments, and names imposed by the backend (routes, JSON fields such as "couriel" or "detteSolidarite", values such as "'epargne'" or "'en_attente'"), which the application must use exactly as provided.

Configuration

No address is hardcoded in the code: addresses are stored in environment files, read by Expo at build time (only "EXPO_PUBLIC_*" variables are included in the application).

File| Purpose| Tracked
".env.example"| Commented template of all variables| Yes
".env.production"| Online server, for the APK, Windows version and CI| Yes (no secrets)
".env"| Developer's local configuration, created by the installer| No

"EXPO_PUBLIC_API_URLS" accepts multiple comma-separated addresses: they are tried in order, and the first one that responds is selected (useful when the local backend switches to another port). The Expo development server similarly selects the first available port from "EXPO_PORTS". The address being used is displayed on the Account screen.

The JWT tokens returned at login are sent with every request and refreshed through "POST /api/auth/refresh", allowing "SECURITE_JWT_OBLIGATOIRE" to be enabled on the backend without modifying the application.

Routes

- Screens: "src/navigation/routes.ts" ("ROUTES" object, organized by area: entry, authentication, member, office). Screens, redirects, and navigation buttons contain no hardcoded paths.
- Server: "src/api/routes.ts" ("ROUTES_API" object), used by "src/api/services.ts".

Dependencies

Complete list with exact installed versions: "DEPENDANCES.md".

Continuous Integration

- "verify.yml": on every push, installation using "scripts/install.sh", unit tests, TypeScript type checking, ESLint, Android bundle generation (with verification of the address taken from ".env.production"), and Expo startup in Docker.

- "build-apk.yml": Android APK as an artifact, on "main", branches matching "refonte/*", and every "v*" tag.

- "build-windows.yml": Windows version (installer and portable ".exe" version), on "main" and every "v*" tag. This is the web export of the application inside an Electron window ("desktop/main.js"): the same code, not a separate application. The executables are not signed: on first launch, Windows SmartScreen displays "Windows protected your PC"; click "More info", then "Run anyway".

Nothing is compiled locally: simply push your changes, then retrieve the APK from the Actions tab.

Versions

Version numbering: "MAJOR.MINOR.PATCH". One short-lived branch per change, merged into "main" using "--no-ff", then tagged.

- "v1.0.0": course application, connected to the old backend.
- "v2.0.0": redesign using "mutuelle-back-v2".
- "v2.1.0", "v2.2.0": Phase 1 fixes, Windows version.
- "v2.3.0": configuration through ".env" files, route tables, installer, Docker environment, unused dependencies removed.
- "v2.4.0": code identifiers in English; server address selection from the login screen ("Change" link below the form), allowing the APK to connect to the demonstration computer ("http://PC_IP_ADDRESS:8080") without rebuilding.

The "phase1/version2" branch contains the same application with ENSPY branding and colors.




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
