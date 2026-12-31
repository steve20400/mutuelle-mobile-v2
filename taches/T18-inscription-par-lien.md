# T18 — Inscription par lien : chacun remplit sa propre fiche

> **Côté serveur : fait** (back-end 1.22.0). **Côté application : à faire.**
> Branche : **`equipe/djomo-nouayou`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : moyenne — deux écrans dans l'espace du bureau. **Le formulaire que remplit la personne
> invitée est une page web servie par le serveur : il n'y a rien à construire pour lui.**

## 1. Pourquoi

Le secrétaire général saisissait lui-même chaque membre : nom, prénom, adresse, téléphone. La
mutuelle vise **environ deux cents membres**. Outre le temps que cela prend, **c'est lui qui se
trompe sur les données de quelqu'un d'autre** — et une adresse mal recopiée ferme d'un coup la
vérification d'adresse, le mot de passe oublié et les reçus d'opération.

Désormais : il envoie un lien à une ou plusieurs adresses, **chacun remplit sa propre fiche**, et
il n'a plus qu'à valider.

> **Valider reste indispensable.** Un lien transféré à quelqu'un d'autre ne doit pas suffire à
> entrer dans la mutuelle. L'étape de validation n'est pas une formalité : c'est elle qui fait la
> différence entre « on m'a invité » et « je suis membre ».

## 2. Ce que le serveur fait déjà

### 2.1 Inviter — **secrétaire général uniquement**

`POST /api/membres/invitations`

```json
{ "courriels": ["alice@exemple.cm", "bruno@exemple.cm"] }
```

Cinquante adresses au maximum à la fois. Réponse :

```json
{ "success": true, "message": "Invitations envoyées.",
  "adresses": { "alice@exemple.cm": "invitee",
                "bruno@exemple.cm": "deja_membre" } }
```

| valeur | ce que l'écran doit dire |
|---|---|
| `invitee` | le lien est parti |
| `deja_membre` | cette adresse est déjà celle d'un membre : rien n'a été fait |
| `courriel_non_parti` | l'invitation existe, **mais le courriel n'est pas parti** — à signaler, pas à masquer |

**Affichez le détail par adresse.** C'est la seule information qui dit au secrétaire général
lesquelles ont réellement reçu le lien ; un simple « envoyé » lui ferait croire que tout le monde
l'a reçu.

Réinviter une adresse déjà invitée **remplace** son lien : le précédent cesse de fonctionner.

### 2.2 Suivre et se prononcer

| | |
|---|---|
| `GET /api/membres/invitations?statut=&page=&taille=` | la liste ; `statut` vaut `ENVOYEE`, `REMPLIE`, `VALIDEE` ou `REFUSEE` |
| `POST /api/membres/invitations/{id}/valider` | crée le compte du membre ; renvoie `membreId` |
| `POST /api/membres/invitations/{id}/refuser` | `{ "motif": "…" }`, 10 à 300 caractères (comme tout refus depuis T15) |

Une invitation porte : `courriel`, `statut`, `dateCreation`, `dateFin`, `dateRemplissage`,
`dateDecision`, et — une fois la fiche remplie — `nom`, `prenom`, `telephone`.

Le **jeton du lien n'est jamais renvoyé** : il n'existe que dans le courriel. N'essayez pas de
reconstruire le lien dans l'application.

| `code` | quand |
|---|---|
| `INVALID_STATUS` | fiche pas encore remplie, ou déjà validée. `params.status` donne l'état réel |
| `INVITATION_NOT_FOUND` | identifiant inconnu |
| `TOO_MANY_INVITATIONS` | plus de 50 adresses d'un coup ; `params.max` |
| `VALIDATION_FAILED` | adresse mal formée, liste vide, ou refus sans motif |

### 2.3 Le formulaire : rien à construire

Le lien mène à une page web servie par le serveur (`/inscription/{jeton}`), en français ou en
anglais selon le navigateur. Elle affiche l'adresse **en lecture seule** — la rendre modifiable
permettrait d'inscrire quelqu'un d'autre avec une invitation reçue par erreur — et demande le nom,
le prénom et le téléphone. Le lien vaut **sept jours**.

Pourquoi une page web et non un écran de l'application : **la personne invitée n'a pas encore
l'application**, et c'est justement ce qu'on lui propose de rejoindre.

### 2.4 Une notification de plus

Quand une fiche est remplie, le **secrétaire général** reçoit une notification de type
`INSCRIPTION_A_VALIDER`, qui ouvre l'onglet « Membres ». À ajouter à votre table des types
(fiche T8). Lui seul la reçoit : c'est lui qui valide.

## 3. Le travail

### 3.1 Écran « Inviter des membres »

Dans l'espace du bureau, visible du **secrétaire général seulement**.

- une zone où coller **plusieurs adresses** — une par ligne, ou séparées par des virgules : il en
  aura deux cents à saisir, pas une ;
- un contrôle de forme avant l'envoi, pour ne pas faire un aller-retour sur une faute de frappe ;
- après l'envoi, **le résultat adresse par adresse** (§ 2.1), avec les trois cas distingués.

### 3.2 Écran « Inscriptions en attente »

La liste, filtrable par état, avec en tête les fiches **à valider** (`REMPLIE`) — ce sont les
seules qui demandent une action.

Sur une fiche remplie : le nom, le prénom, le téléphone et l'adresse tels que la personne les a
saisis, puis **Valider** ou **Refuser** (avec le champ du motif, 10 caractères minimum).

Après validation, le serveur renvoie `membreId` : enchaînez sur la fiche du membre, où le
**mot de passe provisoire** est affiché (fiche T10, § 5.6).

### 3.3 Ce qui ne change pas

L'écran « Enregistrement par le secrétaire général » reste : il sert quand quelqu'un n'a pas
d'adresse courriel utilisable, ou quand il faut créer un compte sur-le-champ.

## 4. C'est fini quand

- [ ] le secrétaire général colle dix adresses, les envoie, et voit **pour chacune** ce qui en a
      été fait ;
- [ ] une adresse déjà membre est signalée comme telle, et non comptée comme invitée ;
- [ ] une personne invitée reçoit le courriel, remplit la fiche dans son navigateur, et le
      secrétaire général reçoit la notification ;
- [ ] il valide, et le compte apparaît dans la liste des membres avec **les données que la
      personne a saisies elle-même** ;
- [ ] un refus sans motif est impossible depuis l'application ;
- [ ] le trésorier et les membres ne voient aucun de ces écrans.

## 5. Pour essayer

Les routes sont en ligne. Connectez-vous comme secrétaire général et invitez **votre propre
adresse** : vous recevrez le courriel et pourrez suivre le parcours en entier.

> En production, les destinataires autorisés sont limités pendant les essais (fiche T9) : si le
> courriel n'arrive pas, c'est probablement ce garde-fou. Le résultat `courriel_non_parti` vous le
> dira — l'invitation existe quand même, et le lien est utilisable si on le récupère.

## 6. Référence

- Routes : `docs/ROUTES-API.md` du dépôt serveur, section *Invitation* et *Inscription*.
- Codes d'erreur : `docs/ERREURS-API.md`.
- Mot de passe provisoire affiché après la création : `taches/T10-mots-de-passe.md`.
- Motif de refus obligatoire : `taches/T15-annulation-et-motifs.md`.
- Types de notification : `taches/T8-notifications.md`.
