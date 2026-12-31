# T10 — Changer son mot de passe, et le retrouver quand il est oublié

> **Côté serveur : fait** (back-end 1.15.0). **Côté application : à faire.**
> Branche : `feat/password-flows`, à partir de `main` — tâche du chef de groupe.
> Taille : moyenne — quatre écrans, plus **une modification du client HTTP** qui concerne
> toute l'application (§ 4). Commencez par celle-là : sans elle, les membres se retrouveront
> coincés sur un écran qui boucle.

## 1. Ce qui manquait

Deux trous dans le logiciel reçu.

**On ne pouvait pas récupérer un mot de passe oublié.** Il fallait demander au secrétariat
de le changer directement en base de données. Pour une mutuelle de 61 membres qui n'ouvrent
l'application que quelques fois par an, c'est le premier motif d'appel au secrétaire général.

**Un mot de passe changé ne fermait aucune session.** Celui qui connaissait l'ancien — vu
par-dessus l'épaule, ou sur un téléphone prêté puis récupéré — restait connecté
indéfiniment : son jeton gardait sa validité, et le jeton de renouvellement lui en fournissait
de neufs pendant des mois. Changer son mot de passe ne protégeait donc de rien.

## 2. Ce que le serveur fait déjà

### 2.1 Changer son mot de passe, en étant connecté

| | |
|---|---|
| `POST /api/auth/password/change-request` | `{ "motDePasseActuel": "..." }` → envoie un code à six chiffres |
| `POST /api/auth/password/change-confirm` | `{ "code": "123456", "nouveauMotDePasse": "..." }` |

Les deux demandent le jeton de connexion et portent sur le compte du jeton — membre **ou**
poste du bureau, le serveur fait les deux.

Pourquoi deux étapes : le mot de passe actuel seul ne suffit pas, parce qu'il est exactement
ce qu'un voleur de téléphone a sous la main. Le code exige en plus l'accès à la boîte aux
lettres.

**Un mot de passe actuel faux compte comme un échec de connexion** : cinq de suite
verrouillent le compte un quart d'heure, comme à l'écran de connexion (tâche T7). Ne laissez
donc pas l'écran réessayer tout seul.

### 2.2 Mot de passe oublié, sans être connecté

| | |
|---|---|
| `POST /api/auth/password/forgot` | `{ "login": "...", "typeCompte": "MEMBRE" }` |
| `POST /api/auth/password/reset` | `{ "login": "...", "typeCompte": "MEMBRE", "code": "123456", "nouveauMotDePasse": "..." }` |

`typeCompte` vaut `"MEMBRE"` ou `"POSTE"`, et `"MEMBRE"` s'il est absent. **Envoyez-le** :
l'identifiant d'un poste du bureau est lui aussi une adresse courriel, et ce peut être la
même que celle du membre qui l'occupe. L'écran sait d'où vient la demande — de la connexion
membre ou de la connexion administration —, le serveur non.

> **`/forgot` répond toujours 200, et toujours la même phrase**, que le compte existe ou non,
> que son adresse soit confirmée ou non, et même quand le quota de trois demandes par heure
> est atteint. **C'est voulu** : un « adresse inconnue » donnerait à qui essaie des adresses au
> hasard la liste de celles qui sont inscrites, c'est-à-dire la liste des membres de la
> mutuelle. N'inventez donc pas de message plus précis, et ne déduisez rien de la réponse.

Affichez le message renvoyé tel quel — « Si un compte correspond, un code vient d'y être
envoyé. » — et enchaînez sur l'écran de saisie du code dans tous les cas.

### 2.3 Mot de passe provisoire donné par le secrétaire général

`POST /api/membres/{id}/reinitialiser-mot-de-passe` — **secrétaire général uniquement**, pas
le reste du bureau, pas le membre lui-même. Pas de corps.

```json
{ "success": true, "message": "...", "motDePasseProvisoire": "K7QM-3TXR-9FHD" }
```

C'est la porte des membres **dont l'adresse n'est pas confirmée** : ils ne peuvent recevoir
aucun code, et sans elle ils resteraient dehors. Rappel de la tâche T9 : sur les 61 vrais
membres, 42 ont une adresse fictive en `@mutuelle.com`.

> Le mot de passe provisoire n'est renvoyé **qu'une seule fois** : le serveur n'en garde que
> l'empreinte. **Affichez-le en grand, avec un bouton « Copier »**, et prévenez que l'écran ne
> pourra pas le remontrer. Le secrétaire général le transmet de vive voix ou par message.
> Douze caractères en trois groupes de quatre, sans `I`, `O`, `0` ni `1`, pour qu'il se dicte
> sans erreur.

### 2.4 Le code

Six chiffres, **dix minutes**, **cinq essais**, un seul code valable à la fois par compte et
par usage — en redemander un annule le précédent. Il n'est **jamais** renvoyé par l'API,
uniquement par courriel. Mêmes règles qu'à la tâche T9, et mêmes codes d'erreur.

**Trois demandes par heure et par compte.** Sur `change-request`, le dépassement est dit
(`TOO_MANY_CODE_REQUESTS`) ; sur `forgot`, il est muet, pour la raison du § 2.2.

### 2.5 Les règles du mot de passe

Elles valent sur **toutes** les routes qui écrivent un mot de passe, y compris
`/api/membres/{id}/modifier-mot-de-passe` et `PUT /api/postes/{id}`, qui existaient avant
cette tâche.

| Règle | Code d'erreur |
|---|---|
| au moins **8 caractères** | `PASSWORD_TOO_SHORT` — `params.min` |
| au plus **72 caractères** | `PASSWORD_TOO_LONG` — `params.max` |
| pas l'un des **10 000 mots de passe les plus courants** | `PASSWORD_TOO_COMMON` |
| ne contient ni le nom, ni le prénom, ni le début de l'adresse | `PASSWORD_CONTAINS_NAME` |
| différent de l'ancien | `PASSWORD_SAME_AS_OLD` |

Ni majuscule ni caractère spécial exigés : ces règles-là poussent à écrire `Motdepasse1!` et
à le noter sur un papier. La limite haute n'est pas une préférence, c'est celle de l'algorithme
de hachage, qui ignore silencieusement ce qui dépasse.

### 2.6 Les codes d'erreur

| `code` | Ce que l'écran fait |
|---|---|
| `WRONG_CURRENT_PASSWORD` | sous le champ « mot de passe actuel » ; **ne réessayez pas tout seul** |
| `ACCOUNT_LOCKED` | cinq essais atteints ; `params.minutes` donne l'attente |
| `EMAIL_NOT_VERIFIED` | l'adresse n'est pas confirmée : proposez l'écran de la tâche T9, ou renvoyez vers le secrétaire général |
| `TOO_MANY_CODE_REQUESTS` | `params.minutes` ; invitez à utiliser le dernier code reçu |
| `CODE_INVALID` | `params.remaining` donne les essais restants — **montrez-les** |
| `CODE_EXPIRED` | proposez « Renvoyer un code » |
| `CODE_TOO_MANY_ATTEMPTS` | idem : il faut repartir d'un code neuf |
| `CODE_NOT_REQUESTED` | aucun code en attente ; renvoyez vers la demande |
| `PASSWORD_*` | sous le champ du nouveau mot de passe (§ 2.5) |
| `SESSION_REVOKED` | **cas particulier, voir § 4** |
| `VALIDATION_FAILED` | le serveur exige **exactement six chiffres** pour le code |

## 3. Ce que le serveur change dans les données

Deux champs apparaissent dans la fiche du membre et dans celle du poste :

- **`doitChangerMotDePasse`** — vrai tant qu'un mot de passe provisoire n'a pas été remplacé
  par son titulaire. Vrai à la création d'un compte, vrai après une réinitialisation par le
  secrétaire général.
- `versionJeton` n'apparaît pas : il est interne au serveur.

## 4. La modification du client HTTP — à faire en premier

Quand un mot de passe change, **tous les jetons déjà délivrés à ce compte deviennent
caducs**, sur tous les téléphones. La demande suivante reçoit :

```
401  { "code": "SESSION_REVOKED", "message": "Votre mot de passe a changé. Connectez-vous de nouveau." }
```

Aujourd'hui, `src/api/client.ts` traite **tout** 401 de la même façon : il tente un
renouvellement, puis laisse remonter l'erreur. Sur un `SESSION_REVOKED`, le renouvellement
sera refusé pour la même raison — un aller-retour pour rien, et l'application reste sur un
écran vide avec un message technique.

À faire dans `src/api/client.ts`, autour de la ligne 229 :

1. lire le `code` de la réponse **avant** de décider ;
2. si c'est `SESSION_REVOKED`, **ne pas** tenter le renouvellement ;
3. effacer les jetons (`SECURE_STORE_KEYS`), vider le cache de React Query, et renvoyer vers
   `app/(auth)/login.tsx` avec le message du serveur.

Ajoutez `sessionRevoked: 'SESSION_REVOKED'` à `src/api/errorCodes.ts`, comme les autres.

C'est le même traitement que pour une déconnexion, à un détail près : **affichez le message**.
Un membre déconnecté sans explication croit à une panne ; là, il faut qu'il comprenne que son
mot de passe a changé — et s'il n'y est pour rien, qu'il s'en inquiète.

## 5. Le travail

### 5.1 « Mot de passe oublié ? » sur l'écran de connexion

`app/(auth)/login.tsx` : un lien sous le bouton, qui mène à un nouvel écran
`app/(auth)/forgot-password.tsx`.

Trois étapes dans le même écran, ou trois écrans, au choix :

1. l'identifiant → `POST /password/forgot` avec le `typeCompte` correspondant à l'onglet de
   connexion d'où l'on vient ;
2. le code à six chiffres + le nouveau mot de passe → `POST /password/reset` ;
3. retour à la connexion, avec le nouveau mot de passe pré-rempli dans le champ identifiant.

Le champ du code : six cases, clavier numérique, collage accepté (le membre fera un
copier-coller depuis sa messagerie).

### 5.2 « Changer mon mot de passe » dans Mon compte

`app/account.tsx` : une entrée qui mène à `app/change-password.tsx`.

1. le mot de passe actuel → `POST /password/change-request` ;
2. le code reçu + le nouveau mot de passe → `POST /password/change-confirm` ;
3. succès : l'application est **déconnectée elle aussi**. Reconnectez le membre
   automatiquement avec son nouveau mot de passe, ou renvoyez-le à l'écran de connexion en le
   prévenant — mais ne le laissez pas sur un écran qui va échouer à la demande suivante.

### 5.3 Un indicateur de solidité

Sous le champ du nouveau mot de passe, une barre et un mot : *faible*, *correct*, *bon*.
Elle ne remplace pas les règles du serveur, elle évite l'aller-retour.

De quoi tenir sans bibliothèque : longueur (le facteur qui compte le plus), variété des
caractères, et absence du nom du membre. N'essayez pas de recopier la liste des 10 000 mots de
passe courants côté application : le serveur s'en charge, et son refus arrive avec un message
clair.

### 5.4 Forcer le changement d'un mot de passe provisoire

Quand la connexion renvoie `data.doitChangerMotDePasse === true`, ouvrez directement l'écran
de changement, sans passer par l'accueil, et sans possibilité de le refermer.

**Important** : dans ce cas le membre n'a pas d'adresse confirmée — c'est pourquoi on lui a
donné un mot de passe provisoire. Il ne peut donc **pas** recevoir de code, et
`change-request` lui répondra `EMAIL_NOT_VERIFIED`. Utilisez
`POST /api/membres/{id}/modifier-mot-de-passe` (`{ ancienMotDePasse, nouveauMotDePasse }`),
qui ne demande pas de code, et qui applique les mêmes règles et ferme les mêmes sessions.

### 5.5 L'écran du secrétaire général

Sur la fiche d'un membre, côté bureau (`app/(board)/`), un bouton **« Donner un mot de passe
provisoire »**, visible du seul secrétaire général.

- une confirmation avant (l'action déconnecte le membre de tous ses appareils) ;
- le mot de passe affiché en grand, avec « Copier » ;
- un avertissement : il ne sera plus affiché.

Mettez ce bouton en avant pour les membres dont `courrielVerifie` est faux : ce sont ceux
pour qui aucune autre voie n'existe.

### 5.6 Le mot de passe de création de compte

`src/constants/index.ts` contient `TEMPORARY_PASSWORD = 'MonMot2Passe!'`, affiché au
secrétaire général quand il crée un membre. C'est **le même pour tous les comptes créés**, et
il est publié dans le code de l'application : tant qu'un nouveau membre ne s'est pas connecté,
n'importe qui connaissant son adresse peut entrer dans son compte. Le serveur ne l'écrit plus
dans ses journaux, et marque désormais ces comptes `doitChangerMotDePasse`, mais la faiblesse
reste.

**Proposition** (à décider avec le groupe, puis à demander côté serveur) : que
`POST /api/membres` renvoie, comme `/reinitialiser-mot-de-passe`, un `motDePasseProvisoire`
tiré au sort, et que l'application l'affiche au lieu de la constante. Côté application, c'est
une ligne : lire le champ de la réponse plutôt que `TEMPORARY_PASSWORD`.

## 5 bis. Le mot de passe provisoire vient maintenant du serveur (back-end 1.25.0)

> **À faire avant tout le reste de cette fiche.** C'est court, et tout le reste en dépend.

Aujourd'hui, `app/(board)/new-member.tsx` affiche au secrétaire général la constante
`TEMPORARY_PASSWORD` de `src/constants/index.ts` — `'MonMot2Passe!'`, le même pour tout le monde,
**publié dans ce dépôt public**. Tant qu'un nouveau membre ne l'a pas changé, n'importe qui
connaissant son adresse entre dans son compte.

La réponse de `POST /api/membres` **porte désormais le mot de passe** :

```json
{ "id": "…", "nom": "…", "motDePasseProvisoire": "k7m2-p4qr-9xtz", "doitChangerMotDePasse": true, … }
```

### Ce qu'il faut faire

1. Dans `app/(board)/new-member.tsx:82`, remplacez la constante par le champ de la réponse :

```tsx
<InfoRow label="Mot de passe provisoire" value={created.motDePasseProvisoire} />
```

2. Dans `app/(member)/activate.tsx:41`, **supprimez la comparaison** avec `TEMPORARY_PASSWORD` :
   c'est le serveur qui dit, par `doitChangerMotDePasse`, qu'un mot de passe doit être remplacé.
   Deviner localement redeviendra faux dès le premier mot de passe tiré au sort.

3. Supprimez `TEMPORARY_PASSWORD` de `src/constants/index.ts`. Un mot de passe n'a rien à faire
   dans le code d'une application distribuée.

### Pourquoi le serveur ne tire pas encore au sort

Le réglage `SECURITY_TEMPORARY_PASSWORD_RANDOM` est **éteint** en production — exprès. Si on
l'allumait maintenant, l'APK installée afficherait sa constante au secrétaire général, qui
transmettrait un mot de passe qui n'est plus celui du compte : **plus aucun nouveau membre ne
pourrait se connecter**.

La réponse porte donc le mot de passe **dans les deux cas** : aujourd'hui c'est la valeur commune,
demain une valeur tirée au sort. Faites le changement ci-dessus **maintenant** — il fonctionne sous
les deux réglages — et prévenez Steve quand l'APK est diffusée. Il allumera le réglage, et chaque
compte aura le sien.

> Ne codez donc aucun test sur la valeur `'MonMot2Passe!'` : elle est destinée à disparaître.

## 6. C'est fini quand

- [ ] un membre qui a oublié son mot de passe le retrouve seul, sans passer par le secrétariat ;
- [ ] la réponse de « mot de passe oublié » est **identique** pour une adresse inscrite et pour
      une adresse inventée — vérifiez-le, c'est l'exigence principale ;
- [ ] après un changement, l'application ouverte sur un **autre** téléphone affiche
      « Votre mot de passe a changé. Connectez-vous de nouveau. » à sa demande suivante, et
      revient à l'écran de connexion — pas un écran vide, pas une erreur technique ;
- [ ] un mot de passe trop court, trop courant ou contenant le nom est refusé **avec le
      message sous le bon champ** ;
- [ ] un compte créé ou réinitialisé ouvre l'écran de changement dès la connexion ;
- [ ] le secrétaire général peut donner un mot de passe provisoire à un membre sans adresse
      confirmée, et le lui lire sans se tromper de caractère.
- [ ] l'écran de création de membre affiche le mot de passe **reçu du serveur**, et la constante
      `TEMPORARY_PASSWORD` n'existe plus nulle part dans le code ;
- [ ] `activate.tsx` ne compare plus rien localement : c'est `doitChangerMotDePasse` qui décide.

## 7. Pour essayer sans le serveur du groupe

Les quatre routes sont en ligne. L'adresse de l'API est déjà dans
`src/constants/index.ts`. Pour un essai de bout en bout il faut un compte dont **l'adresse est
confirmée** (sinon aucun code ne part) : passez par l'écran de la tâche T9, ou demandez au
responsable du serveur de confirmer votre adresse d'essai.

Sans adresse confirmée, vous pouvez tout de même vérifier :

- le comportement de `/forgot` (toujours 200, même phrase) ;
- tous les refus des § 2.5 et § 2.6 ;
- la fermeture des sessions, via `/reinitialiser-mot-de-passe` — c'est le parcours le plus
  simple à reproduire, puisqu'il renvoie le mot de passe provisoire dans la réponse.

## 8. Référence

- Routes : `docs/ROUTES-API.md` du dépôt serveur, section *Auth* et *Membre*.
- Codes d'erreur et messages, en français et en anglais : `docs/ERREURS-API.md`.
- Forme des erreurs (`code`, `params`, `message`) : `taches/T0-socle-securite.md`.
- Codes à six chiffres et adresses confirmées : `taches/T9-courriels.md`.
- Verrouillage après cinq échecs : `taches/T7-anti-robot.md`.
