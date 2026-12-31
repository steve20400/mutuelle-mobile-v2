# T14 — L'assistant qui guide dans l'application

> **Côté serveur : fait** (back-end 1.20.0), **mais sans clé de fournisseur** : l'assistant sert
> pour l'instant son message de repli. C'est volontaire — vous pouvez écrire et essayer tout
> l'écran sans attendre qu'un compte Google soit créé (§ 6).
> **Côté application : à faire.** Branche : **`equipe/tadonkeng-coretta`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : moyenne. Un bouton, un écran de discussion.

## 1. Ce qu'on veut

À « Où est le bouton pour demander une aide ? », l'assistant répond avec les **vrais libellés** —
« Touchez l'onglet "Aides et retraits", puis "Demander une aide" » — et propose un bouton
**« Y aller »** qui ouvre l'écran.

**Il ne répond jamais de mémoire.** Un modèle de langage ne connaît pas notre application et
inventerait des boutons si on le laissait faire. Tout ce qu'il sait vient d'un fichier de
connaissances tenu côté serveur, qui décrit chaque écran, chaque onglet, chaque bouton et chaque
règle. Mettre l'assistant à jour, c'est modifier ce fichier — pas le programme.

## 2. Ce que le serveur fait déjà

### 2.1 Poser une question

`POST /api/assistant/messages` — avec le jeton.

```json
{ "messages": [ { "auteur": "membre",    "texte": "Où est le bouton pour demander une aide ?" },
                { "auteur": "assistant", "texte": "Touchez l'onglet « Aides et retraits »…" },
                { "auteur": "membre",    "texte": "et pour un retrait ?" } ],
  "ecran": "member.home",
  "langue": "fr" }
```

| champ | |
|---|---|
| `messages` | le fil, du plus ancien au plus récent. `auteur` vaut `membre` ou `assistant`. 40 maximum ; **seuls les dix derniers** sont transmis au modèle |
| `texte` | 500 caractères maximum par message |
| `ecran` | l'écran affiché, facultatif : il aide l'assistant à comprendre « ici » et « ce bouton » |
| `langue` | `fr` ou `en`. Français par défaut |

> **N'envoyez pas le rôle** : le serveur le prend dans le jeton. Sinon n'importe qui se dirait
> trésorier pour obtenir la description des écrans du bureau.

Réponse :

```json
{ "texte": "1. Touchez l'onglet « Aides et retraits ».\n2. Touchez « Demander une aide ».",
  "ecran": "member.requests" }
```

`ecran` peut être `null` : il n'y a alors pas d'écran à proposer, et **pas de bouton « Y aller »**.

### 2.2 Amorcer l'écran

`GET /api/assistant/accueil` renvoie les **trois questions suggérées** (dans la langue demandée) et
la **liste fermée des écrans** que l'assistant peut désigner :

```json
{ "suggestions": ["Où est le bouton pour demander une aide ?", "…", "…"],
  "ecrans": ["account", "auth.signIn", "member.home", "board.dashboard", "…"] }
```

Ces clés sont celles de `src/navigation/routes.ts`, en pointillé. **Servez-vous de la liste pour
vérifier au démarrage que vous savez ouvrir tous les écrans qu'il peut proposer** : si une clé
manque chez vous, le bouton « Y aller » ne mènerait nulle part.

### 2.3 Les garde-fous

Trois, et il est utile de savoir qu'ils existent :

1. les consignes interdisent au modèle de sortir du fichier de connaissances et lui imposent de
   répondre « Je ne sais pas, adressez-vous au bureau » plutôt que d'inventer ;
2. le schéma de réponse ne lui laisse choisir l'écran que dans la liste fermée ;
3. le serveur **revérifie** l'écran reçu et l'efface s'il n'est pas dans la liste.

**Aucune donnée personnelle ne part** vers le fournisseur : ni nom, ni solde, ni montant. C'est
pourquoi l'assistant explique **où** voir un solde et ne le dit jamais. N'essayez pas de lui
envoyer le compte de la personne pour qu'il réponde mieux.

### 2.4 Les limites

| | |
|---|---|
| `TOO_MANY_ATTEMPTS` (429) | **20 messages par heure et par compte**. `params.seconds` donne l'attente |
| `VALIDATION_FAILED` | message vide, discussion vide, ou texte de plus de 500 caractères |
| message de repli | quota du fournisseur dépassé, panne ou délai trop long : le serveur répond quand même, avec le texte de repli et `ecran: null` |

Le repli est un **200**, pas une erreur : affichez-le comme une réponse de l'assistant, et
proposez les trois questions suggérées à côté.

## 3. Le travail

### 3.1 Le bouton

Un bouton flottant « Assistant » sur les écrans connectés — espace membre **et** espace bureau.
Pas sur les écrans de connexion : il faut un jeton.

### 3.2 L'écran de discussion

`app/assistant.tsx` :

- des bulles, une saisie, un indicateur « l'assistant écrit… » pendant l'attente ;
- l'historique gardé **pendant la session** seulement — ne l'enregistrez pas sur le téléphone, ce
  serait conserver des questions qui ne regardent personne ;
- au premier affichage, les **trois questions suggérées** de `/accueil`, touchables ;
- sous une réponse qui porte un `ecran`, un bouton **« Y aller »** qui fait
  `router.push(ROUTES...)` à partir de la clé.

Pour traduire la clé en route : une table `{'member.requests': ROUTES.member.requests, …}`. Si la
clé est inconnue, **n'affichez pas le bouton** plutôt que d'afficher un bouton qui échoue.

### 3.3 Le contrôle des libellés — à ajouter à votre CI

C'est la pièce qui empêche l'assistant de vieillir. Le fichier de connaissances cite les libellés
entre « ». Le jour où un bouton est renommé dans l'application sans que le fichier suive,
l'assistant indique un bouton qui n'existe plus.

Un script de votre CI doit donc :

1. lire `src/main/resources/assistant/knowledge_fr.md` du dépôt serveur (adresse brute GitHub) ;
2. extraire tous les libellés cités entre « » ;
3. **échouer** si l'un d'eux n'existe plus dans vos textes.

> Tant que les textes de l'application ne sont pas centralisés dans un fichier de langue (tâches
> T1 et T2, encore à faire côté mobile), ce contrôle ne peut pas tourner : il n'y a rien à
> comparer. **Faites T1 d'abord**, puis ce script — sinon le fichier de connaissances se
> désaccordera en silence.

Côté serveur, un contrôle équivalent tourne déjà : il vérifie que chaque écran de la liste fermée
est bien décrit dans les deux fichiers de connaissances, et qu'aucun écran décrit n'est absent de
la liste.

## 4. C'est fini quand

- [ ] une liste de **20 questions** préparées par le groupe (« où est… », « comment… »,
      « pourquoi mon prêt est refusé ») obtient la bonne réponse et le bon écran pour **au moins
      18** d'entre elles, en français **et** en anglais ;
- [ ] une question hors sujet reçoit « Je ne sais pas, adressez-vous au bureau » ;
- [ ] un membre ne se voit jamais proposer un écran du bureau ;
- [ ] le bouton « Y aller » ouvre bien l'écran annoncé ;
- [ ] la clé du fournisseur n'apparaît **ni dans le dépôt, ni dans l'APK** — elle n'est que sur le
      serveur, et l'application ne la voit jamais.

## 5. La clé : ce qu'il ne faut pas refaire

La clé de la phase de cours était **lisible dans l'APK** : n'importe qui pouvait l'extraire et
consommer le quota, voire s'en servir pour autre chose. On ne la réutilise pas, et la nouvelle
n'est **jamais** dans l'application : l'application parle à notre serveur, et c'est notre serveur
qui parle au fournisseur. C'est aussi ce qui permet de limiter à 20 messages par heure.

## 6. Pour essayer maintenant

Le serveur répond déjà, sans clé : vous recevez le message de repli et `ecran: null`. C'est
suffisant pour écrire tout l'écran — bulles, saisie, attente, suggestions, erreurs.

Pour voir de vraies réponses, demandez au responsable du serveur de renseigner la clé
(`ASSISTANT_API_KEY`) le temps d'une séance. Les quotas de l'offre gratuite se vérifient dans
Google AI Studio.

## 7. Référence

- Routes : `docs/ROUTES-API.md` du dépôt serveur, section *Assistant*.
- Fichier de connaissances : `src/main/resources/assistant/knowledge_fr.md` et `_en.md`.
- Liste fermée des écrans : `src/main/resources/assistant/ecrans.txt`, et `src/navigation/routes.ts` ici.
- Forme des erreurs : `taches/T0-socle-securite.md`.
