# T6 — Bornes des montants et saisie contrôlée

> **Côté serveur : fait** (back-end 1.10.0, en production). **Côté application : à faire.**
> Branche : **`equipe/fonkwa-hermann`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : petite. Indépendante des autres, mais elle gagne à passer après
> [T1](T1-messages-et-langage.md) (les messages viennent du catalogue).

## 1. Le défaut, en une ligne de code

`src/components/kit.tsx`, ligne 389 :

```ts
onChangeText={(t) => onChange(t.replace(/[^\d\s]/g, ''))}
```

Tout ce qui n'est pas un chiffre ou une espace est **supprimé en silence**. Quelqu'un qui
colle `2000*5` voit apparaître **`20005`** — vingt mille cinq francs au lieu de dix mille —
et rien ne le prévient. C'est le défaut relevé à l'évaluation.

## 2. Ce que le serveur fait maintenant

**Les bornes sont réglables par le secrétaire général**, pas écrites dans le code : ce sont
des décisions de la mutuelle. L'application les lit :

```
GET /api/parametres/limites
{ "minEpargne": 500.00,  "maxEpargne": 5000000.00,
  "minEmprunt": 500.00,  "maxEmprunt": 5000000.00,
  "minRetrait": 500.00,  "maxRetrait": 5000000.00,
  "minRemboursement": 500.00, "minSolidarite": 500.00 }
```

**Lisez-les, ne les recopiez pas** : si quelqu'un change un chiffre en assemblée, une valeur
écrite en dur dans l'application deviendrait fausse le jour même.

> **Correction, back-end 1.25.0.** Cette fiche annonçait depuis le début des bornes « réglables par
> le secrétaire général ». Elles étaient bien en base et bien appliquées, mais `PUT /api/parametres`
> **ne les recopiait pas** : il fallait toucher la base directement. C'est réparé — les huit bornes
> se modifient par l'API, un maximum passé sous son minimum est refusé (`AMOUNT_RANGE_INVALID`), et
> chaque changement va au journal avec l'avant et l'après.
>
> Rien ne change pour vous : continuez à **lire** `/api/parametres/limites`. Mais un écran de
> réglages pour le secrétaire général est désormais possible — à ajouter si le groupe le veut, ce
> n'est pas exigé par cette fiche.

Le remboursement et la solidarité n'ont pas de maximum fixe : ils sont plafonnés par ce que
la personne doit réellement, que le serveur seul connaît. De même, un emprunt reste limité à
l'épargne × le facteur, et un retrait à l'épargne disponible.

### Les codes d'erreur

| `code` | Quand | `params` |
|---|---|---|
| `AMOUNT_TOO_LOW` | sous le minimum | `min` — la borne, à afficher |
| `AMOUNT_TOO_HIGH` | au-dessus du maximum | `max` |
| `INSUFFICIENT_SAVINGS` | retrait au-dessus de l'épargne | `available` |
| `AMOUNT_INVALID_FORMAT` | le montant n'est pas un nombre, ou a des centimes | — |
| `VALIDATION_FAILED` | 0, négatif, ou plus de 12 chiffres | `errors.montant` |

> **Un piège dans lequel je suis tombé, et qui vous concerne.** Le franc CFA n'a pas de
> centimes, mais l'API renvoie **tous** ses montants avec deux décimales : la dette
> d'inscription arrive en `50000.00`. Un montant entier écrit ainsi est **accepté** ; seul un
> centime réel (`1500.50`) est refusé. Si vous reformatez un montant reçu avant de le
> renvoyer, ne supprimez pas les décimales « pour faire propre » — ce n'est pas nécessaire,
> et c'est une occasion de casser quelque chose.

## 3. Le travail, dans `AmountField`

### 3.1 Ne plus rien supprimer en silence

Si le texte saisi ou collé contient autre chose que des chiffres et des espaces :
**le laisser tel quel**, afficher sous le champ

> « Saisissez uniquement le montant, en chiffres (pas de calcul ni de lettres) »

et **désactiver le bouton**. La personne voit ce qu'elle a collé et comprend ce qu'on attend
d'elle, au lieu d'envoyer un montant qu'elle n'a jamais voulu.

### 3.2 Guider la saisie

- Espace réservé : `Min. 500 FCFA`.
- Aide sous le champ : `Entre 500 et 5 000 000 FCFA`, **avec les bornes lues sur le serveur**.
- Séparateur de milliers affiché pendant la frappe (`1 500 000`), retiré avant l'envoi.

### 3.3 Contrôler au fil de la saisie

Vide, sous le minimum, au-dessus du maximum, au-dessus du disponible (épargne pour un
retrait, dette pour la solidarité). Le message va **sous le champ**, et le bouton reste grisé
tant que la valeur est fausse.

Le serveur refait tous ces contrôles — c'est voulu, un contrôle d'écran n'est jamais une
protection. Mais la personne ne doit pas avoir besoin d'envoyer sa demande pour apprendre
qu'elle est trop petite.

## 4. C'est fini quand

- [ ] Coller `2000*5` affiche le message **au lieu d'envoyer 20005**.
- [ ] Les bornes affichées viennent de `/api/parametres/limites`, pas du code.
- [ ] Le bouton reste grisé tant que le montant est vide, trop petit, trop grand ou
      au-dessus du disponible, avec le message sous le champ.
- [ ] Un montant renvoyé par le serveur (`50000.00`) se repaie sans erreur.
- [ ] Les montants s'affichent avec un séparateur de milliers pendant la saisie.

## 5. Référence

`docs/ERREURS-API.md` pour les codes et leurs paramètres ; les bornes sont dans
`parametres_generaux`, et l'écran des paramètres du bureau permet déjà de les modifier
puisqu'il envoie l'objet entier.
