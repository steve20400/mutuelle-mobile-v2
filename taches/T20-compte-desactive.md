# T20 — Compte désactivé, jamais supprimé

> **Côté serveur : fait** (back-end 1.23.0). **Côté application : à faire.**
> Branche : **`equipe/eyenga-zambo`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : petite — un bandeau sur l'accueil et un bouton qui ouvre le logiciel de courrier.

## 1. La règle, telle que Steve l'a fixée

Quand la dette de solidarité d'un membre atteint **250 000 FCFA**, son compte est **désactivé** —
et c'est tout : il n'est **jamais supprimé**. Concrètement :

- il **se connecte** normalement et ouvre l'application comme avant ;
- son écran d'accueil lui dit que son compte est désactivé ;
- il **peut encore payer** — c'est ainsi qu'il en sortira ;
- il ne peut plus **rien demander** : ni retrait, ni emprunt, ni aide ;
- il est **exclu du renflouement** à l'ouverture d'un exercice ;
- les **pénalités de retard continuent** de courir sur ses emprunts en cours ;
- pour être réactivé, il **écrit au secrétaire général**.

> La désactivation s'applique **dès que la dette atteint le seuil**, sans attendre la fin de
> l'exercice : elle ne peut l'atteindre qu'en s'accumulant, et attendre reviendrait à laisser
> demander un prêt à quelqu'un qui doit déjà un quart de million.
>
> La **réactivation est automatique** : dès que la dette repasse sous le seuil, l'état du compte
> est recalculé. Personne n'a de bouton « réactiver » — sinon un compte pourrait être actif avec
> 250 000 de dette.

## 2. Ce que le serveur fait déjà

### 2.1 Savoir qu'un compte est désactivé

Le champ **`etat`** de la fiche du membre vaut `"Inactif"`. C'est lui qui décide d'afficher le
bandeau. (Les autres valeurs : `"a jour"` et `"non a jour"`.)

### 2.2 Les demandes sont refusées, et le motif est dit

`POST /api/sorties/demande-retrait`, `demande-pret` et `demande-aide` répondent **409** avec :

```json
{ "code": "ACCOUNT_DEACTIVATED", "message": "Votre compte est désactivé : votre dette de solidarité a atteint le plafond. …" }
```

> Ce code est **explicite exprès**. Sans lui, la demande échouerait de toute façon — la solidarité
> n'est pas soldée — mais le message parlerait de solidarité et le membre ne comprendrait pas
> dans quelle situation il est.

Les versements, eux, **passent normalement** : épargne, solidarité, inscription, remboursement.
Ne grisez pas ces boutons.

### 2.3 Écrire au secrétaire général

`GET /api/membres/{id}/reactivation` — le membre lui-même ou le bureau.

```json
{ "destinataire": "secretaire.general@mutuelle.test",
  "objet": "Réactivation de mon compte — Kamga Hervé",
  "corps": "Bonjour,\n\nMon compte à la Mutuelle ENSPY est désactivé. Ma dette de solidarité s'élève à 250000 FCFA.\n\n…" }
```

**Pourquoi le serveur fournit le texte** : il vient du catalogue de messages, comme tout le reste
(fiche T1). On reformule le message sans toucher à l'application, et il est déjà en français et en
anglais.

## 3. Le travail

### 3.1 Le bandeau sur l'accueil

Sur `app/(member)/(tabs)/home.tsx`, quand `etat === "Inactif"` : un bandeau visible, pas une
pastille discrète. Il doit dire **trois choses** :

1. le compte est désactivé ;
2. **payer reste possible**, et c'est la sortie ;
3. le bouton pour écrire au secrétaire général.

Dites le montant de la dette : c'est l'information qui permet de savoir combien verser.

### 3.2 Le bouton « Écrire au secrétaire général »

**Pas de messagerie dans l'application** — c'est un choix de Steve, et il tient au temps réel
qu'elle imposerait pour rien. Le bouton ouvre le logiciel de courrier du téléphone :

```ts
import * as Linking from 'expo-linking';

const { destinataire, objet, corps } = await api.get(`/membres/${id}/reactivation`);
Linking.openURL(`mailto:${destinataire}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps)}`);
```

> **Le texte doit rester modifiable** : c'est un brouillon, pas un formulaire. Le logiciel de
> courrier s'en charge — ne le verrouillez pas, et n'envoyez rien à la place de la personne.
>
> `encodeURIComponent` n'est pas facultatif : le corps contient des sauts de ligne et des
> apostrophes.

Prévoyez le cas où aucun logiciel de courrier n'est installé (`Linking.canOpenURL`) : affichez
alors l'adresse du secrétaire général, copiable.

### 3.3 Les écrans de demande

Quand le compte est désactivé, **n'affichez pas** les boutons « Demander une aide », « Retirer de
mon épargne » et « Nouvelle demande » — ou affichez-les désactivés avec la raison. Un bouton qui
répond toujours par un refus est un bouton de trop.

Mais **laissez les boutons de versement** : ce sont eux qui servent.

### 3.4 Côté bureau

Sur la fiche d'un membre, montrez l'état. Le bureau n'a **pas** de bouton « réactiver » : il n'en
existe pas côté serveur, et c'est voulu.

## 4. C'est fini quand

- [ ] un membre dont la dette atteint le seuil **se connecte** et voit son accueil ;
- [ ] le bandeau lui dit que son compte est désactivé, **combien il doit**, et que payer reste
      possible ;
- [ ] le bouton ouvre son logiciel de courrier avec l'objet et le texte déjà écrits, **modifiables** ;
- [ ] les trois boutons de demande sont absents ou désactivés, et les versements fonctionnent ;
- [ ] après un versement qui fait repasser la dette sous le seuil, le bandeau **disparaît tout
      seul** au rechargement — sans intervention de personne.

## 5. Pour essayer

Le jeu d'essai du serveur contient un membre dans cette situation :
`herve.kamga@mutuelle.test`. Sur le serveur de production, utilisez un compte d'essai — **n'allez
pas modifier la dette d'un vrai membre pour voir l'écran**.

## 6. Référence

- Codes d'erreur : `docs/ERREURS-API.md`, entrée `ACCOUNT_DEACTIVATED`.
- Textes et catalogue de messages : `taches/T1-messages-et-langage.md`.
- Pénalités de retard : `taches/T13-journal.md` (elles figurent au journal).
