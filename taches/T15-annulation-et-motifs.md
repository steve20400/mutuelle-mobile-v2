# T15 — Annuler sa demande, et savoir pourquoi elle est refusée

> **Côté serveur : fait** (back-end 1.21.0). **Côté application : à faire.**
> Branche : **`equipe/meli-kuete`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : petite côté écrans. **Mais la tâche T15 est plus large que cela** : elle comprend aussi
> les diagrammes et la campagne de tests, qui sont du travail de groupe (§ 5).
>
> ⚠️ **Changement de contrat** : les routes de refus exigent désormais un corps. Les appels
> existants sans corps recevront `VALIDATION_FAILED`. Voir § 2.2.

## 1. Les deux manques

**Un membre ne pouvait pas annuler sa propre demande.** Une épargne déclarée par erreur, un
retrait demandé puis plus nécessaire : il fallait demander au trésorier de la *refuser*,
c'est-à-dire déranger quelqu'un pour défaire ce qu'on vient de faire soi-même.

**Un refus n'avait pas de motif.** Le membre voyait « demande refusée » sans savoir pourquoi, et
n'avait d'autre recours que d'aller demander.

## 2. Ce que le serveur fait déjà

### 2.1 Annuler

| | |
|---|---|
| `POST /api/versements/{id}/annuler` | tant que le statut est `en_attente` |
| `POST /api/sorties/{id}/annuler` | tant que le statut est `en_attente_secretaire_general` **ou** `en_attente_tresorier` |

Pas de corps. Les deux renvoient une **confirmation**, pas l'opération :

```json
{ "success": true, "id": "3f2a…", "statut": "annule" }
```

> L'opération elle-même n'est pas renvoyée, et c'est volontaire : son membre est chargé à la
> demande et la session de base de données est fermée avant l'écriture de la réponse. La
> sérialiser échouerait — c'est exactement ce qui est arrivé à la première version de cette route.
> **Rechargez la liste** après l'annulation ; le flux de la tâche T12 vous y invite de toute façon.

> **Réservées au demandeur — le bureau compris.** Un membre du bureau qui essaie reçoit
> `FORBIDDEN_NOT_OWNER`. Annuler n'est pas refuser : c'est défaire son propre geste, et le journal
> distingue les deux. Ne proposez donc **pas** de bouton « Annuler » dans l'espace bureau.

| `code` | quand |
|---|---|
| `INVALID_STATUS` | déjà validée, déjà refusée, déjà annulée. `params.status` donne l'état réel |
| `FORBIDDEN_NOT_OWNER` | ce n'est pas la demande de la personne |
| `PIN_REQUIRED` | l'annulation est une opération d'argent : la preuve du code secret s'applique (fiche T5) |

### 2.2 Refuser, avec motif — **changement de contrat**

Ces quatre routes prennent maintenant un corps **obligatoire** :

```
POST /api/versements/{id}/refuser
POST /api/sorties/{id}/refuser-sg
POST /api/sorties/{id}/refuser-tr
POST /api/remboursements/{id}/refuser
```

```json
{ "motif": "Somme non reçue à la trésorerie." }
```

**Entre 10 et 300 caractères.** « non » n'est pas un motif, et c'est le membre qui paie le temps
perdu à comprendre. Sans corps, ou trop court : `VALIDATION_FAILED`.

### 2.3 Le motif est montré au membre

Le champ **`motifRefus`** apparaît dans le versement, la sortie et le remboursement renvoyés par
l'API. Il est `null` tant qu'il n'y a pas eu de refus — et pour les refus antérieurs à cette
version : on n'invente pas un motif qui n'a jamais été donné.

La notification « demande refusée » le porte aussi : c'est souvent là que le membre le lira.

## 3. Le travail côté application

### 3.1 Bouton « Annuler ma demande »

Sur les listes du membre, pour chaque ligne **encore en attente** :

- `app/(member)/(tabs)/payments.tsx` — « Mes versements » ;
- `app/(member)/(tabs)/requests.tsx` — « Mes demandes » ;
- `app/(member)/(tabs)/loans.tsx` — les demandes d'emprunt en cours d'examen.

Une confirmation avant, courte. Après l'annulation, invalidez les clés concernées (le flux de la
tâche T12 s'en charge aussi, mais ne comptez pas dessus pour l'écran où l'on vient d'agir).

**N'affichez le bouton que si le statut le permet** : un bouton qui répond `INVALID_STATUS` est un
bouton de trop.

### 3.2 Le champ « motif » dans les écrans du bureau

Les quatre écrans de refus doivent maintenant demander le motif avant d'envoyer : un champ de
texte, 10 caractères minimum, avec le compteur. Prévenez que le membre le lira — cela change la
façon dont on l'écrit.

### 3.3 Afficher le motif au membre

Sous une demande refusée, afficher `motifRefus`. S'il est `null` (refus d'avant cette version),
afficher « Motif non précisé » plutôt qu'un blanc.

### 3.4 Un statut de plus

`annule` s'ajoute à `en_attente`, `accepte`, `refuse` pour les versements, et à la liste des
statuts de sortie. **Vérifiez vos `switch` et vos badges de statut** : un statut inconnu qui
tombe dans une branche par défaut affiche souvent un libellé faux plutôt que rien.

## 4. C'est fini quand

- [ ] un membre annule sa propre déclaration d'épargne en attente, et la liste se met à jour ;
- [ ] le bouton n'apparaît pas sur une demande déjà validée ;
- [ ] un refus sans motif est impossible depuis l'application — le champ est obligatoire avant
      l'envoi, et pas seulement refusé par le serveur ;
- [ ] le membre voit le motif sous sa demande refusée, et dans la notification ;
- [ ] le statut `annule` s'affiche correctement partout.

## 5. Le reste de la tâche T15 : travail de groupe

Le document des tâches range aussi sous T15 deux chantiers qui ne sont pas du code d'application :

**Les diagrammes** (cas d'utilisation, classes techniques, activité, états-transitions, séquence)
— à refaire en tenant compte de tout ce qui a été ajouté : code secret, codes à usage unique,
jetons d'appareil, notifications, journal, niveaux de sécurité. Les états-transitions de Versement
et de Sortie doivent inclure le nouveau statut `annule`.

**La campagne de tests** : la matrice « parcours × rôle × résultat attendu », passée sur l'APK par
au moins deux personnes, chaque défaut devenant un ticket. Côté serveur, les parcours sont déjà
vérifiés automatiquement à chaque modification (291 vérifications), mais **cela ne remplace pas
l'essai sur un vrai téléphone** : ce que vérifie le serveur, c'est qu'il répond juste, pas qu'un
membre comprenne l'écran.

## 6. Référence

- Routes : `docs/ROUTES-API.md` du dépôt serveur, sections *Versement*, *Sortie*, *Remboursement*.
- Codes d'erreur : `docs/ERREURS-API.md`.
- Code secret avant une opération : `taches/T5-soldes-et-code-avant-operation.md`.
- Mise à jour en direct des listes : `taches/T12-temps-reel.md`.
