# T16 — Payer par Mobile Money

> **Côté serveur : fait** (back-end 1.24.0, migration V36). **Côté application : à faire.**
> Branche : `feat/mobile-money`, à partir de `main`.
> Taille : moyenne — mais c'est la fiche à lire **en entier** avant d'écrire une ligne.

## 1. La seule chose à retenir

**« Demande acceptée » n'est pas « payé ».**

Les deux opérateurs répondent tout de suite — et leur réponse ne dit rien du paiement. Le membre
doit encore taper son code sur son téléphone. Un écran qui affiche « Paiement effectué » après la
réponse immédiate ment, et il mentira surtout le jour où le membre refusera de payer.

Tout le reste de cette fiche découle de là.

## 2. Ce qui n'a pas changé

- **Les espèces fonctionnent comme avant** (fiche T19). Beaucoup de membres n'ont pas de compte
  Mobile Money, les frais ne conviennent pas à toutes les sommes, et le réseau n'est pas toujours
  là. Ne retirez **rien**.
- **Le trésorier valide toujours.** La confirmation de l'opérateur remplace le fait de *constater*
  l'arrivée de la somme, pas la décision. Il garde la main, notamment pour refuser un montant
  inattendu.
- **L'opération se crée d'abord**, le paiement vient après. On ne paie jamais « dans le vide » :
  un paiement sans opération ne se rattacherait à rien.

## 3. Les routes

### 3.1 Lancer le paiement d'une opération existante

`POST /api/paiements` — le membre lui-même ou le bureau.

```json
{ "typeOperation": "VERSEMENT", "operationId": "…", "operateur": "MTN_MOMO", "numero": "670000000" }
```

| Champ | Valeurs |
|---|---|
| `typeOperation` | `VERSEMENT`, `SORTIE` ou `REMBOURSEMENT` |
| `operationId` | l'identifiant rendu quand l'opération a été créée |
| `operateur` | `MTN_MOMO` ou `ORANGE_MONEY` |
| `numero` | neuf chiffres, avec ou sans `+237` — le serveur normalise |

**Il n'y a pas de montant** : il vient de l'opération. Le laisser passer dans la demande
permettrait de prélever une somme sans rapport avec ce que le membre a déclaré.

**Réponse : `202 Accepted`**, et non 201. C'est volontaire, et c'est le cœur du sujet. Le corps
porte le paiement, avec `etat: "DEMANDE"`.

### 3.2 Suivre le paiement

`GET /api/paiements/{reference}` — rend l'état **après avoir interrogé l'opérateur**.

`GET /api/paiements/operation/{typeOperation}/{operationId}` — tous les paiements d'une opération,
du plus récent au plus ancien (un paiement échoué peut être repris : il reste dans la liste).

### 3.3 Les rappels

`POST /api/paiements/rappel/mtn/{jeton}` et `.../orange/{jeton}` — **l'application n'y touche
jamais.** C'est l'opérateur qui appelle. Ils sont documentés ici pour que personne ne s'étonne de
les voir dans la liste des routes.

## 4. Les quatre états

| État | Ce que ça veut dire | Ce que l'écran affiche |
|---|---|---|
| `DEMANDE` | la demande est partie, le membre n'a pas encore répondu | « Composez votre code sur votre téléphone » + une attente |
| `ABOUTI` | l'opérateur confirme | « Paiement reçu — en attente de validation du trésorier » |
| `ECHOUE` | refusé : code faux, solde insuffisant, ou refus du membre | le motif, et un bouton « Recommencer » |
| `EXPIRE` | aucune réponse au bout de quinze minutes | « Sans réponse » + « Recommencer » |

> `EXPIRE` n'est **pas** un échec : l'argent n'a peut-être jamais quitté le compte du membre, mais
> personne n'en sait rien. Ne dites jamais « paiement refusé » dans ce cas — si la somme est
> finalement partie, le membre vous accusera à juste titre.

## 5. Le travail

### 5.1 L'écran d'attente

Après le `202`, interrogez `GET /api/paiements/{reference}` **toutes les trois à cinq secondes**,
pendant deux minutes au plus, puis espacez. Montrez une attente honnête :

> « Demande envoyée à MTN MoMo. Composez votre code sur votre téléphone pour confirmer. »

Pas de « Paiement en cours… » ambigu, et surtout **pas de coche verte** tant que l'état n'est pas
`ABOUTI`.

**Orange Money est différent** : il ne fait pas sonner le téléphone, il rend une page de paiement
à ouvrir dans le navigateur. Le serveur conserve la réponse de l'opérateur ; pour la version
actuelle, affichez l'attente de la même façon — la page de redirection viendra quand la mutuelle
aura un compte marchand (voir §7).

### 5.2 Ne jamais relancer deux fois

Le serveur refuse un second paiement sur la même opération (`PAYMENT_ALREADY_RUNNING`, 409) — mais
**désactivez quand même le bouton** après le premier appui. Un double appui sur un réseau lent est
la façon la plus courante de payer deux fois, et une protection dont l'utilisateur dépend doit
exister des deux côtés.

### 5.3 Où placer le bouton

Sur une opération déjà créée dont le moyen est `MOBILE_MONEY` (fiche T19) et dont le statut est
`en_attente` : un bouton « Payer maintenant ». Sur les opérations en espèces, **rien** : le serveur
répond `PAYMENT_NOT_MOBILE_MONEY`.

### 5.4 Côté trésorier

Sur la liste des versements en attente, distinguez clairement :

- **paiement confirmé par l'opérateur** → il n'a plus à constater, seulement à valider ou refuser ;
- **espèces** → comme aujourd'hui, il constate puis valide.

Sans cette distinction, il validera deux fois la même somme. C'est le point le plus important de
l'écran du bureau.

## 6. Les erreurs

| Code | Sens | Ce qu'on affiche |
|---|---|---|
| `PAYMENT_NOT_MOBILE_MONEY` | 400 — l'opération est en espèces | ne devrait pas arriver : le bouton n'aurait pas dû être là |
| `PAYMENT_ALREADY_RUNNING` | 409 — un paiement est déjà en cours | ouvrez l'écran de suivi du paiement existant |
| `PAYMENT_PHONE_INVALID` | 400 — numéro mal formé | « Indiquez un numéro à neuf chiffres » |
| `PAYMENT_REFUSED` | 502 — l'opérateur a refusé la demande | le message du serveur, et « Recommencer » |
| `PAYMENT_TOO_MANY_REQUESTS` | 429 — dix demandes par heure au plus | « Patientez un moment » |
| `OPERATOR_PAYMENT_NOT_FOUND` | 404 | référence inconnue |

Les textes sont dans `docs/ERREURS-API.md`, en français et en anglais : **affichez `message`**, ne
réécrivez pas les phrases (fiche T1).

## 7. Pour essayer — à lire avant de s'étonner

**Aucune clé d'opérateur n'est fournie, et ce n'est pas un oubli.** Ni MTN ni Orange ne délivrent
de clés sans compte marchand, lequel suppose une entité enregistrée, des pièces et un délai. La
mutuelle n'en a pas : c'est une association d'anciens de l'école, pas un commerce.

Sans clé, le serveur **journalise** la demande et **ne fait jamais aboutir** un paiement :

- `POST /api/paiements` répond bien `202` et crée le paiement en `DEMANDE` ;
- l'état **reste** `DEMANDE`, puis passe à `EXPIRE` au bout de quinze minutes ;
- l'opération suit le chemin d'aujourd'hui : le trésorier valide à la main.

**C'est exactement ce qu'il faut pour écrire l'application** : tous les écrans, toutes les erreurs
et toute l'attente se construisent et s'essaient ainsi. Ce qui ne peut pas être essayé sans compte
marchand, c'est uniquement le passage à `ABOUTI`.

> Si vous voulez voir l'écran de succès, **ne trichez pas côté serveur** : forcez l'état dans votre
> propre code, le temps du développement. La passerelle de repli refuse volontairement de faire
> aboutir un paiement, même pour faire plaisir aux essais — un paiement qui aboutit tout seul
> crédite une caisse qui n'a rien reçu.

## 8. C'est fini quand

- [ ] un membre crée un versement en Mobile Money, appuie sur « Payer maintenant », et voit un
      écran d'attente qui lui dit de composer son code ;
- [ ] cet écran ne montre **aucune** confirmation tant que l'état n'est pas `ABOUTI` ;
- [ ] un second appui ne lance pas un second paiement ;
- [ ] les quatre états ont chacun leur affichage, et `EXPIRE` ne dit pas « refusé » ;
- [ ] les espèces fonctionnent exactement comme avant ;
- [ ] sur l'écran du trésorier, un paiement confirmé par l'opérateur se distingue d'un paiement en
      espèces.

## 9. Référence

- L'étude complète, avec les cinq pièges et les décisions prises :
  `docs/ETUDE-MOBILE-MONEY.md` du dépôt du back-end.
- Choix du moyen de paiement : `taches/T19-moyen-de-paiement.md`.
- Textes et erreurs : `taches/T1-messages-et-langage.md`, `docs/ERREURS-API.md`.
