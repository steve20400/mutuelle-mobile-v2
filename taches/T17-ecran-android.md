# T17 — L'écran Android : boutons du téléphone et applications récentes

> **Tâche entièrement mobile** : il n'y a rien à faire côté serveur.
> **Partie A : déjà faite** (version 2.4.1, les deux présentations). Il reste le contrôle à la
> main sur un téléphone.
> **Partie B : à faire.** Branche : **`equipe/teme-israel`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : petite, mais elle demande un **rebuild de l'APK** (plugin de configuration natif).

## 1. Partie A — les onglets au-dessus des boutons d'Android : fait, à vérifier

L'application s'affiche **bord à bord** (`"edgeToEdgeEnabled": true` dans `app.json`, imposé par
Expo SDK 54 et Android 15) : elle dessine aussi **sous** la barre de navigation du téléphone
(retour, accueil, applications récentes). Une hauteur fixe de barre d'onglets annule la marge que
React Navigation ajoute pour cette barre, et les onglets passaient dessous.

C'est corrigé dans `src/components/common/TabIcon.tsx` : la hauteur de la zone système du bas
(`insets.bottom`) s'ajoute à la hauteur et au retrait du bas.

**Ce qui reste : le contrôle à la main**, et il ne peut pas être automatisé.

- [ ] sur un téléphone en **navigation à trois boutons** ;
- [ ] sur un autre en **navigation par gestes** ;
- [ ] dans **les deux thèmes** ;
- [ ] avec une **grande taille de police** système.

Chaque onglet et chaque bouton du bas doit se toucher sans difficulté. Passez aussi en revue tout
ce qui est collé en bas : boutons d'action en pied d'écran, feuilles du bas (dont la demande de
code secret), messages éphémères, **fin des listes** — `contentContainerStyle: { paddingBottom:
insets.bottom + 16 }`, sans quoi le dernier élément reste caché — et les formulaires clavier
ouvert.

> **Règle à retenir** : ne jamais écrire une hauteur fixe en bas d'écran sans y ajouter
> `insets.bottom`.

## 2. Partie B — la vignette des applications récentes montre les soldes

### Le problème, et pourquoi la solution évidente ne marche pas

`useAppLock` verrouille l'application quand elle passe en arrière-plan, et redemande le code
secret au retour. Mais **Android photographie l'écran au moment où l'on quitte l'application**,
pour en faire la vignette des applications récentes. On y lit les soldes et les noms **sans
connaître le code secret** : il suffit d'appuyer sur le bouton des applications récentes.

Afficher un cache depuis JavaScript au passage en arrière-plan **ne suffit pas** : la vignette est
prise avant que le cache soit dessiné. Il faut un mécanisme natif.

### Deux mécanismes, selon la version d'Android

**Android 13 et plus — `setRecentsScreenshotEnabled(false)`**

La vignette devient un aperçu vide aux couleurs de l'application, et **les captures d'écran
restent possibles** — ce qui compte, puisque le groupe en a besoin pour le rapport.

À ajouter par un petit plugin de configuration Expo, `plugins/withRecentsProtection.js`, **sur le
modèle de `plugins/withCleartextTraffic.js`** qui existe déjà. Celui-ci agit sur le manifeste ;
le vôtre doit insérer l'appel dans `MainActivity.onCreate`, ce qui se fait avec
`withMainActivity` au lieu de `withAndroidManifest` :

```js
const { withMainActivity } = require('expo/config-plugins');
```

Puis déclarez-le dans `app.json`, à côté de `"./plugins/withCleartextTraffic.js"`.

Le plugin s'applique à `expo prebuild`, que la CI exécute déjà : **il n'y a rien à faire à la
main**, mais il faut **reconstruire l'APK** pour le voir.

**Android 12 et moins — `FLAG_SECURE`**

Posé par `expo-screen-capture` (`ScreenCapture.preventScreenCaptureAsync()`). La vignette devient
noire, mais **les captures et l'enregistrement d'écran sont bloqués aussi**.

> **À proposer, pas à imposer.** Mettez-le dans « Mon compte → Sécurité », sous le nom
> « Protection renforcée », avec une phrase qui dit ce qu'on perd : plus de captures d'écran.
> L'imposer empêcherait le groupe de produire les copies d'écran du rapport et des tests.

### Ce que chaque mécanisme protège

| | la vignette | les captures d'écran |
|---|---|---|
| Android 13+, sans rien faire de plus | **vide** | possibles |
| Android 12 et moins, protection renforcée | **noire** | bloquées |

Le verrouillage par code secret au retour **reste en place** dans les deux cas : la vignette vide
empêche de *voir*, le code secret empêche d'*agir*. Ce sont deux protections différentes, et il
faut les deux.

## 3. C'est fini quand

- [ ] sur Android 13 ou plus : après avoir ouvert l'écran des soldes, le bouton des applications
      récentes montre une vignette **sans aucune donnée** ;
- [ ] avec la protection renforcée activée : la vignette est **noire** aussi sur Android 12 ;
- [ ] au retour dans l'application, le **code secret est demandé** ;
- [ ] les captures d'écran fonctionnent toujours **tant que la protection renforcée est éteinte** ;
- [ ] la partie A est vérifiée sur deux téléphones, dans les deux modes de navigation (§ 1).

## 4. Pourquoi cette tâche compte plus qu'elle n'en a l'air

C'est la seule fuite de données qui ne passe **ni par le réseau, ni par un compte**. Tout le reste
du travail de sécurité — jeton, code secret, codes par courriel, journal — protège ce qui sort du
téléphone. Ici, les soldes d'un membre sont lisibles par qui attrape son téléphone déverrouillé
pendant dix secondes, sans rien savoir d'autre. Et cela ne se voit pas : rien dans l'application
n'indique que la vignette existe.

## 5. Référence

- Plugin existant à copier : `plugins/withCleartextTraffic.js`.
- Verrouillage au retour : `src/hooks/useAppLock.ts`.
- Code secret : `taches/T4-code-secret.md` et `taches/T5-soldes-et-code-avant-operation.md`.
- Thèmes, pour la couleur des icônes de la barre d'Android : `taches/T3-themes.md`.
