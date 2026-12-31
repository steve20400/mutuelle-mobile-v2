# T3 — Thème ENSPY adouci et choix de l'apparence

> **Tâche entièrement dans l'application : il n'y a rien à faire côté serveur.**
> Branche : **`equipe/julio-tagne`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : moyenne, mécanique. Ne dépend d'aucune autre fiche et aucune ne l'attend :
> elle peut se faire en parallèle de T1 et T2.

## 1. Les deux problèmes

**On ne peut pas changer de thème en cours de route.** Les couleurs viennent d'un objet
constant `COLORS` (`src/constants/index.ts`) utilisé dans des `StyleSheet.create(...)`
calculés **une seule fois au chargement du fichier**. Même en remplaçant les valeurs, les
écrans déjà construits garderaient les anciennes. Aujourd'hui : **130 usages de `COLORS.`
dans 21 fichiers**, dont 16 avec un `StyleSheet.create`.

**La version orange fait mal aux yeux.** Sur la branche `phase1/version2`, l'orange
principal est saturé à 100 % (`#F97A00`), et il sert même à signaler une **réussite** — ce
qui détruit le sens des couleurs : on ne distingue plus un succès d'un avertissement.

## 2. Ce qu'il faut construire

### 2.1 `src/theme/`

| Fichier | Contenu |
|---|---|
| `tokens.ts` | Deux objets **de forme strictement identique** : `blueTheme` (le `COLORS` actuel) et `enspyTheme` (la palette du §3). Un type `Theme` les contraint, pour qu'un jeton oublié dans l'un soit une erreur de compilation. |
| `ThemeProvider.tsx` | Le contexte, le thème courant, la fonction pour en changer, la lecture et l'écriture du choix. |
| `index.ts` | Le crochet `useTheme()`. |

**Attention à la forme des jetons.** Le `COLORS` actuel n'a ni `background`, ni `text`, ni
`textSoft` : les écrans utilisent `gray.50`, `gray.900`… alors que la palette ENSPY est
pensée en rôles. Décidez de la forme commune **avant** de convertir le premier écran,
sinon vous convertirez deux fois. Le plus simple : garder l'échelle de gris dans les deux
thèmes **et** ajouter les jetons de rôle (`background`, `text`, `textSoft`, `primaryTint`,
`primaryPressed`), puis migrer les écrans vers les rôles au fur et à mesure.

### 2.2 Des styles qui suivent le thème

Chaque fichier passe de :

```ts
const styles = StyleSheet.create({ card: { backgroundColor: COLORS.white } });
```

à :

```ts
const makeStyles = (t: Theme) => StyleSheet.create({ card: { backgroundColor: t.surface } });
// dans le composant :
const theme = useTheme();
const styles = useMemo(() => makeStyles(theme), [theme]);
```

Le `useMemo` n'est pas une optimisation : sans lui, une feuille de styles est recréée à
chaque rendu.

### 2.3 Ce qui doit suivre aussi

Les logos, la **barre d'état** (`expo-status-bar` — texte sombre sur le thème clair), l'écran
de démarrage animé (`src/components/common/AnimatedSplash.tsx`) et les **icônes d'onglets**
(`src/components/common/TabIcon.tsx`).

`logo-blanc.png` est déjà dans `assets/images/` sur `main`. **`logo-sombre.png` n'y est
pas** : il n'existe que sur la branche `phase1/version2`. Récupérez-le de là.

### 2.4 Le choix dans « Mon compte »

Un réglage « Apparence » dans `app/account.tsx`, enregistré (`src/lib/storage.ts`) et
rechargé au démarrage. **Le bleu reste le thème par défaut** : c'est celui que l'évaluateur
apprécie, l'ENSPY est une option.

## 3. La palette ENSPY

Contrastes **recalculés et vérifiés** pour cette fiche, sur le fond crème `#FAF7F4` qui est
le vrai fond des écrans — et non sur du blanc, qui donnerait des chiffres légèrement
flatteurs. Le minimum exigé pour un texte est 4,5:1.

| Jeton | Couleur | Sur le fond crème | Usage |
|---|---|---|---|
| `primary` | `#A6461A` | **5,60:1** | boutons, liens, onglet actif, en-têtes |
| `primaryPressed` | `#8A3A16` | **7,29:1** | bouton appuyé |
| `primaryTint` | `#FBEDE3` | — | fonds de cartes mises en avant, puces |
| `accent` | `#C06A1F` | **3,70:1** | icônes et petits repères **seulement** — insuffisant pour du texte courant |
| `background` | `#FAF7F4` | — | fond des écrans (blanc chaud, moins éblouissant) |
| `text` | `#1F1A17` | **16,15:1** | textes |
| `textSoft` | `#5F5650` | **6,71:1** | textes secondaires |
| `success` | `#2E7D4F` | **4,73:1** | réussite — **vert, jamais orange** |
| `warning` | `#8A5A00` | **5,55:1** | en attente |
| `error` | `#B3261E` | **6,12:1** | erreur, refus |

Tout passe le seuil de 4,5:1, sauf `accent` à 3,70:1 : c'est pour cela qu'il est réservé
aux icônes et aux petits repères. **Ne vous en servez pas pour du texte ni pour un grand
aplat** — c'est exactement l'erreur de la première version.

Ce qui change par rapport à l'orange actuel : la saturation du ton principal tombe de 88 %
à 73 %, et l'orange vif ne sert plus de fond. C'est ce qui « faisait mal aux yeux ».

## 4. C'est fini quand

- [ ] On change de thème depuis « Mon compte » **sans redémarrer l'application**.
- [ ] Tous les écrans des trois rôles suivent, y compris la barre d'état, les logos,
      l'écran de démarrage et les icônes d'onglets.
- [ ] `grep -rn "COLORS\." src/ app/` ne renvoie plus rien en dehors de `src/theme/tokens.ts`.
- [ ] Le choix survit à la fermeture de l'application.
- [ ] Le bleu est toujours le thème par défaut.
- [ ] Un succès est vert dans les deux thèmes.

## 5. Un conseil d'ordre

Ne convertissez pas les 21 fichiers d'un coup. Commencez par `src/components/ui/index.tsx`
et `src/components/kit.tsx` : la plupart des écrans passent par eux, et une bonne partie
suivra le thème sans autre intervention. Vous verrez tout de suite si la forme des jetons
choisie au §2.1 tient la route.
