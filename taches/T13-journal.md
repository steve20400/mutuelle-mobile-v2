# T13 — Le journal : qui a fait quoi

> **Côté serveur : fait** (back-end 1.19.0). **Côté application : à faire.**
> Branche : **`equipe/kenne-diha`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : moyenne. Deux écrans, dont un très simple.

## 1. Pourquoi

Le logiciel reçu ne gardait **aucune trace** de qui avait fait quoi. Le président et le
commissaire aux comptes n'avaient donc aucun moyen de contrôler le bureau autrement qu'en croyant
sur parole — ce qui, dans une structure qui manie l'argent de soixante et une personnes, est
exactement ce qu'un commissaire aux comptes est là pour ne pas faire.

## 2. Deux journaux, et c'est voulu

| | qui le lit | ce qu'il contient |
|---|---|---|
| **Journal des opérations** | **président et commissaire aux comptes**, eux seuls | les actes du bureau et les demandes des membres |
| **Journal de sécurité** | **le titulaire du compte**, lui seul | ses connexions, ses changements de mot de passe ou de code secret |

Pourquoi séparés : les connexions d'une personne et ses changements de mot de passe **ne regardent
pas le bureau**. Les mettre dans le journal général lui donnerait une vue sur la vie privée des
comptes, sans aucun rapport avec le contrôle des finances qui justifie l'existence du journal.

> **Le secrétaire général n'a pas accès au journal des opérations.** Ce n'est pas un oubli : le
> journal existe pour contrôler les actes du bureau, et celui qui en fait le plus ne décide pas de
> ce qui s'y lit. Si le groupe veut l'y ajouter, c'est une ligne côté serveur — mais dites-le
> explicitement, ne le supposez pas.

**Exception** : une réinitialisation de mot de passe faite **par le secrétaire général** figure au
journal général. Ce n'est plus la vie privée d'un titulaire, c'est l'action d'un membre du bureau
sur le compte d'un autre.

> **Aucune valeur secrète n'y figure jamais** : ni mot de passe, ni code secret, ni code à usage
> unique, ni jeton. Les journaux disent qu'un mot de passe a changé, jamais lequel. N'essayez pas
> d'en afficher un : il n'y en a pas.

## 3. Ce que le serveur fait déjà

### 3.1 Lire le journal des opérations

`GET /api/journal` — **président et commissaire aux comptes**, en lecture seule.

| paramètre | |
|---|---|
| `depuis`, `jusqua` | `aaaa-mm-jj`, facultatifs. Le dernier jour est pris **en entier** |
| `action` | un seul type, facultatif (voir § 3.2) |
| `membreId` | le membre concerné, facultatif |
| `page`, `taille` | `0` et `50` par défaut ; `taille` plafonnée à 200 |

```json
{ "total": 412, "page": 0, "pages": 9, "lignes": [ { … } ] }
```

Une ligne :

| champ | |
|---|---|
| `dateAction` | quand |
| `typeActeur` | `MEMBRE`, `POSTE`, ou `SYSTEME` quand le serveur agit seul (rappels, échéances) |
| `acteurId`, `roleActeur` | qui : l'identifiant, et l'intitulé du poste **tel qu'il était au moment de l'action** — un poste change de titulaire d'un exercice à l'autre |
| `action` | quoi |
| `typeCible`, `cibleId` | sur quoi : `versement`, `sortie`, `membre`, `parametres`… |
| `membreId` | le membre concerné, qui **n'est pas toujours celui qui agit** |
| `montant` | s'il y en a un |
| `statutAvant`, `statutApres` | le changement d'état de l'opération |
| `details` | le particulier : pour `PARAMETRES_MODIFIES`, chaque paramètre changé avec `avant` et `apres` |
| `adresseIp`, `appareil` | d'où |

### 3.2 La liste des actions

`GET /api/journal/actions` renvoie les noms des actions possibles. **Servez-vous-en pour
construire le filtre** : une liste recopiée dans l'application se désaccorde à la première action
ajoutée côté serveur.

Pour l'affichage, il vous faut une traduction par action (`SORTIE_ACCEPTEE_PAR_TRESORIER` →
« Sortie validée par le trésorier »). Mettez-la dans vos fichiers de langue, avec un repli sur le
nom brut : une action nouvelle doit s'afficher lisiblement, pas disparaître.

### 3.3 Son activité, pour chacun

`GET /api/auth/activite` — **toujours le compte du jeton**, et aucun paramètre ne permet d'en
désigner un autre. Même forme de réponse (`total`, `page`, `pages`, `lignes`).

Une ligne : `dateAction`, `action`, `adresseIp`, `appareil`.

Actions possibles : `CONNEXION`, `MOT_DE_PASSE_FAUX`, `COMPTE_VERROUILLE`,
`MOT_DE_PASSE_CHANGE`, `MOT_DE_PASSE_REINITIALISE`, `CODE_SECRET_CHOISI`, `CODE_SECRET_CHANGE`,
`CODE_SECRET_FAUX`, `COURRIEL_CONFIRME`.

### 3.4 En ajout seulement

La base elle-même **refuse** toute modification et toute suppression dans ces deux tables : un
déclencheur les rejette. Un journal qu'on peut réécrire ne prouve rien. Il n'y a donc, côté
serveur, aucune route d'écriture — ne cherchez pas, et ne proposez pas de bouton « effacer ».

## 4. Le travail

### 4.1 L'écran « Journal » (espace bureau)

`app/(board)/journal.tsx`, visible du **président et du commissaire aux comptes uniquement** —
masquez l'entrée pour les autres rôles plutôt que de laisser le serveur répondre 403.

- liste chronologique, de la plus récente à la plus ancienne, en pagination infinie ;
- une ligne lisible d'un coup d'œil : **qui**, **quoi**, **sur qui**, **montant**, **heure** ;
- filtres : période (deux dates), type d'action, membre ;
- mise à jour en direct par le flux de la tâche T12 : à chaque événement, invalidez `['journal']`.

Pour « sur qui », vous avez `membreId` : résolvez le nom avec la liste des membres déjà en cache,
ne demandez pas une fiche par ligne.

### 4.2 « Activité de connexion » (Mon compte)

`app/account.tsx` → une entrée vers un écran simple : la liste de `GET /api/auth/activite`.

Soignez une chose : **`MOT_DE_PASSE_FAUX` et `COMPTE_VERROUILLE` doivent sauter aux yeux**. C'est
le seul endroit où quelqu'un peut s'apercevoir qu'on essaie son compte.

### 4.3 Export CSV (facultatif)

`expo-file-system` et `expo-sharing`. Utile au commissaire aux comptes, qui travaillera
probablement sur un tableur. À faire en dernier, et seulement si le reste est fini.

## 5. C'est fini quand

- [ ] le parcours « demande de retrait → validation SG → validation trésorier » montre **trois
      lignes dans le bon ordre**, avec les bons acteurs et les bonnes heures ;
- [ ] le président et le commissaire aux comptes voient l'écran ; le trésorier, le secrétaire
      général et les membres ne le voient pas ;
- [ ] les filtres par période, par action et par membre fonctionnent ensemble ;
- [ ] chacun voit sa propre activité de connexion, et **personne ne voit celle d'un autre** ;
- [ ] aucun mot de passe, aucun code secret n'apparaît nulle part — il n'y en a pas dans les
      données, vérifiez que vous n'en inventez pas à l'affichage.

## 6. Pour essayer

Les routes sont en ligne. Connectez-vous comme président ou commissaire aux comptes et appelez
`GET /api/journal` : le journal se remplit déjà, puisque le serveur y écrit depuis sa mise en
ligne. C'est le meilleur moyen de voir à quoi ressemblent de vraies lignes avant de dessiner
l'écran.

## 7. Référence

- Routes : `docs/ROUTES-API.md` du dépôt serveur, sections *Journal*, *Activite* et *Auth*.
- Mise à jour en direct : `taches/T12-temps-reel.md`.
- Mot de passe provisoire donné par le SG : `taches/T10-mots-de-passe.md`.
- Contestation d'une opération : `taches/T11-niveaux-de-securite.md`.
