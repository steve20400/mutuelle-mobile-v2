# Mutuelle ENSPY — mobile app (v2)

Expo / React Native app for the ENSPY mutual aid association, connected to the
[`mutuelle-back-v2`](https://github.com/steve20400/mutuelle-back-v2) back end (Spring Boot,
French routes under `/api`). Version 2.0.0 is a rewrite: the previous app (v1.0.0) called a
different back end, with a different model (sessions, financial statements), and none of its
routes were still compatible.

## One-command installation

```bash
./scripts/install.sh              # Linux, macOS (Node.js 20.19 or newer)
scripts\install.bat               # Windows (double-click works too)
./scripts/install.sh --docker     # without Node.js: Expo runs in Docker
```

The script checks Node.js, installs the exact dependencies from `package-lock.json`
(`npm ci`; they are never stored in the repository), creates `.env`, connects the app
to the local back end if it is running on this PC (otherwise to the online server), picks a free
port for Expo, then starts Expo: scan the QR code with **Expo Go**, with the phone and PC on the
same Wi-Fi network. For a complete offline environment, first run the back-end repository's
installer (MySQL, API and fictitious test data in Docker).

Test accounts for the local back end: see the back end's README (password `Test2026!`).

## Two logins, five roles

The app's interface is in French; tab names are translated below.

| Login | Role | Tabs |
|---|---|---|
| Member (email) | Member | Home · Payments · Loans · Aid and withdrawals |
| Board (position ID) | Secretary General | Home · Members · Disbursements · Loans · Management |
| | Treasurer | Home · Members · Payments · Disbursements · Loans |
| | President, auditor | Home · Members · Payments · Disbursements · Loans (read-only) |

The account screen (identity, password, PIN code, logout) opens from the avatar at the top right.

**New member journey**: the Secretary General (SG) registers them (temporary password
`MonMot2Passe!`) → at first login, the member chooses their own password → they
declare payment of their registration fee → the treasurer validates it → full access.

**Money flow**: every payment in (savings, solidarity, registration, repayment) is
declared by the member, then validated by the treasurer. Every outflow (aid, withdrawal,
loan) is reviewed by the SG, then paid by the treasurer; for aid or a withdrawal, the
member then confirms receipt.

## Code organization

```
app/                      screens (expo-router)
  (auth)/                 member/board login, PIN code
  (member)/               activation, registration, then the member's tabs (tabs/)
  (board)/                board tabs filtered by role, member details, new member
  account.tsx             account screen, shared by both logins
src/navigation/routes.ts  screen table: the only place where their paths are written
src/api/routes.ts         server routes called by the app
src/api/services.ts       one function per server route
src/api/client.ts         HTTP client: address selection, token, refresh, errors
src/config/               settings read from the .env files
src/hooks/useData.ts      queries and actions (TanStack Query)
src/store/authStore.ts    session: account type, member, position, lock
src/components/kit.tsx    screen building blocks (header, tiles, lists, callouts, segments)
src/utils/labels.ts       status labels and colors
src/components/common/ServerSetting.tsx   server address selection at login
plugins/                  Android setting (http:// addresses allowed for the demo)
```

**Development language: English.** Functions, components, variables, files and code folders
are named in English. The following stay in French: text displayed in the app, comments, and
names imposed by the server (routes, JSON fields such as `couriel` or `detteSolidarite`,
values such as `'epargne'` or `'en_attente'`), which the app must use exactly as they are.

## Configuration

No address is written in the code: they are in the environment files, which Expo reads
**at build time** (only `EXPO_PUBLIC_*` variables are included in the app).

| File | Purpose | Committed |
|---|---|---|
| `.env.example` | commented template of every variable | yes |
| `.env.production` | online server, for the APK, the Windows version and CI | yes (no secrets) |
| `.env` | developer's machine, created by the installer | no |

`EXPO_PUBLIC_API_URLS` accepts several comma-separated addresses: they are tried in order
and the first one that responds is used (useful when the local back end has fallen back to
another port). The Expo development server likewise picks the first free port in
`EXPO_PORTS`. The address in use is shown on the **Compte** (Account) screen.

The JWT tokens returned at login are sent with every request and renewed through
`POST /api/auth/refresh`, so `SECURITE_JWT_OBLIGATOIRE` can be enabled on the back end
without changing the app.

## Routes

- **Screens**: `src/navigation/routes.ts` (`ROUTES` object, grouped by area: entry,
  authentication, member, board). Screens, redirects and navigation buttons contain
  no hard-coded paths.
- **Server**: `src/api/routes.ts` (`ROUTES_API` object), used by `src/api/services.ts`.

## Dependencies

Full list with the exact installed versions: [`DEPENDANCES.md`](DEPENDANCES.md).

## Continuous integration

- `verify.yml`: on every push, installation through `scripts/install.sh`, unit tests,
  TypeScript type check, ESLint, Android bundle build (checking the address taken from
  `.env.production`), and Expo startup in Docker.
- `build-apk.yml`: Android APK as an artifact, on `main`, the `refonte/*` branches
  and every `v*` tag.
- `build-windows.yml`: Windows version (installer and portable `.exe`), on `main`
  and every `v*` tag. It is the app's web export inside an Electron window
  (`desktop/main.js`): the same code, no separate app. The executables are not
  signed: on first launch, Windows SmartScreen shows "Windows protected your PC";
  click "More info", then "Run anyway".

Nothing is built locally: just push, then download the APK from the Actions tab.

## Versions

`MAJOR.MINOR.PATCH` numbering. One short branch per change,
merged into `main` with `--no-ff`, then tagged.

- `v1.0.0`: the course app, connected to the old back end.
- `v2.0.0`: rewrite on `mutuelle-back-v2`.
- `v2.1.0`, `v2.2.0`: phase 1 fixes, Windows version.
- `v2.3.0`: configuration through `.env` files, route tables, installer, Docker
  environment, unused dependencies removed.
- `v2.4.0`: code identifiers in English; server address selection from the login
  screen ("Changer" link below the form), to connect the APK to the demo computer
  (`http://PC_IP_ADDRESS:8080`) without rebuilding.

The `phase1/version2` branch carries the same app in ENSPY colors.
