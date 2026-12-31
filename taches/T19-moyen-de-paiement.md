# T19 — Mobile Money **ou** espèces : le choix, à chaque opération

> **Côté serveur : fait** (back-end 1.23.0). **Côté application : à faire.**
> Branche : **`equipe/doutse-ouandji`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : petite — un choix à ajouter sur les écrans de demande, et une mention dans les listes.
> **Rien ne casse** : une version de l'application qui n'envoie pas le choix continue de marcher.

## 1. Ce qui est demandé

**L'arrivée du Mobile Money ne remplace pas le paiement direct.** Tout le monde n'a pas de compte
chez un opérateur, les frais ne conviennent pas à toutes les sommes, et le réseau n'est pas
toujours là. Pour **chaque opération**, la personne choisit :

- **Mobile Money** (MTN MoMo, Orange Money), ou
- **espèces**, remises de la main à la main — et dans ce cas, **à qui** : au trésorier, au
  secrétaire général, ou à un autre responsable désigné.

Et ce choix est **enregistré avec l'opération**.

> **Pourquoi cela compte au-delà du confort.** Le trésorier valide un versement « quand il a reçu
> la somme », sans que rien ne dise *comment* elle est arrivée ni *à qui*. Le jour où une somme
> manque, personne ne peut dire si elle devait passer par l'opérateur ou par les mains de
> quelqu'un. Le journal (fiche T13) dit qui a validé ; il ne disait pas par où l'argent est passé.

## 2. Ce que le serveur fait déjà

Deux champs s'ajoutent au corps des **sept** demandes : épargne, solidarité, inscription,
remboursement, retrait, emprunt, aide.

```json
{ "membreId": "…", "montant": 50000,
  "moyenPaiement": "ESPECES", "remisA": "Trésorier" }
```

| champ | |
|---|---|
| `moyenPaiement` | `MOBILE_MONEY` ou `ESPECES`. **Facultatif** : absent, l'opération est enregistrée sans moyen précisé |
| `remisA` | **obligatoire** avec `ESPECES`, **interdit** avec `MOBILE_MONEY` — en Mobile Money, l'argent ne passe par les mains de personne |

Les deux champs reviennent dans l'opération renvoyée et dans les listes, donc **dans l'historique
du membre et dans les écrans du bureau**.

| `code` | quand |
|---|---|
| `CASH_RECIPIENT_REQUIRED` | espèces sans dire à qui |
| `PAYMENT_METHOD_INCONSISTENT` | Mobile Money **et** un destinataire : choisissez l'un ou l'autre |

> ⚠️ **Choisir « Mobile Money » ne déclenche aucun paiement.** C'est une **intention** : la
> personne annonce comment elle compte payer. Le paiement réellement conduit par l'opérateur est
> la tâche T16, qui n'est pas faite. D'ici là, le trésorier valide comme pour les espèces, après
> avoir constaté l'arrivée de la somme. **Ne laissez pas l'écran suggérer qu'un paiement est
> parti** — ce serait le pire des malentendus possibles sur de l'argent.

## 3. Le travail

### 3.1 Le choix sur les écrans de demande

Sur les sept écrans, sous le montant : deux options, **Mobile Money** et **Espèces**.

Quand « Espèces » est choisi, un second champ apparaît : **à qui**. Proposez les deux postes —
« Trésorier », « Secrétaire général » — **et** un champ libre pour un autre responsable désigné :
c'est explicitement prévu, et la liste des postes ne suffit pas.

Quand « Mobile Money » est choisi, **n'envoyez pas `remisA`** : le serveur refuse la combinaison.

**Souvenez-vous du dernier choix** du membre et proposez-le par défaut : la plupart des gens
paieront toujours de la même façon, et leur reposer la question à chaque fois est une friction
inutile. Mais laissez-le toujours visible et modifiable.

### 3.2 La mention dans les listes

Dans « Mes versements », « Mes demandes », « Mes emprunts » et dans les écrans du bureau : une
petite mention du moyen, et pour les espèces, le destinataire.

C'est surtout utile **au bureau** : le trésorier qui valide doit savoir s'il attend un versement
sur son téléphone ou une somme en main — et, si c'est en main, si elle lui revient à lui ou au
secrétaire général.

`moyenPaiement` peut être `null` pour les opérations d'avant cette version : affichez
« non précisé » plutôt qu'un blanc.

### 3.3 Pour « Mobile Money », un mot d'explication

Une ligne sous le choix : le paiement n'est pas automatique, le membre règle par son opérateur
comme d'habitude, et le trésorier validera ensuite. Mieux vaut une phrase de trop qu'un membre
qui croit avoir payé.

## 4. C'est fini quand

- [ ] les sept écrans de demande proposent le choix, et le transmettent ;
- [ ] « Espèces » demande **à qui**, avec les deux postes et un champ libre ;
- [ ] « Mobile Money » n'envoie pas de destinataire — et le refus `PAYMENT_METHOD_INCONSISTENT`
      n'arrive jamais, parce que l'écran l'empêche ;
- [ ] le moyen apparaît dans l'historique du membre **et** dans les écrans du bureau ;
- [ ] une opération d'avant cette version affiche « non précisé » et non un blanc ;
- [ ] aucun écran ne laisse croire qu'un paiement Mobile Money a été envoyé.

## 5. Référence

- Routes et corps : `docs/ROUTES-API.md` du dépôt serveur.
- Codes d'erreur : `docs/ERREURS-API.md`.
- Validation par le trésorier : `taches/T15-annulation-et-motifs.md`.
- Journal des opérations : `taches/T13-journal.md`.
