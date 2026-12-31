# T5 — Soldes masqués, et code secret avant chaque opération d'argent

> **Côté serveur : fait** (back-end 1.9.0, en production, **réglage encore désactivé**).
> **Côté application : à faire.**
> Branche : `feat/balance-privacy`, à partir de `main` — tâche du chef de groupe.
> Taille : petite — mais elle **dépend entièrement de [T4](T4-code-secret.md)**, qui doit
> être faite et vérifiée d'abord.

## 1. Le problème, en une phrase

Un téléphone déverrouillé et posé sur une table laisse voir les soldes de son propriétaire,
et permet d'envoyer une demande de retrait en son nom. La session est ouverte : rien d'autre
n'est demandé.

## 2. Ce que le serveur fait déjà

**Quinze routes refusent désormais une opération d'argent sans la preuve qu'un code secret
vient d'être saisi** — le jeton court de T4, envoyé dans l'en-tête `X-Pin-Token`. Sans lui,
elles répondent `401 PIN_REQUIRED`.

Les sept demandes d'un membre :

```
POST /api/versements/inscription      POST /api/sorties/demande-pret
POST /api/versements/solidarite       POST /api/sorties/demande-retrait
POST /api/versements/epargne          POST /api/sorties/demande-aide
POST /api/remboursements
```

Les huit validations et refus du bureau :

```
POST /api/versements/{id}/accepter    POST /api/sorties/{id}/accepter-sg
POST /api/versements/{id}/refuser     POST /api/sorties/{id}/refuser-sg
POST /api/remboursements/{id}/valider POST /api/sorties/{id}/accepter-tr
POST /api/remboursements/{id}/refuser POST /api/sorties/{id}/refuser-tr
```

Trois points importants :

- **La preuve est liée au compte.** Son sujet doit être celui du jeton de connexion : une
  preuve obtenue sur un autre compte est refusée.
- **Elle dure 5 minutes.** Au-delà, `401 PIN_REQUIRED` : il faut redemander le code.
- **Les lectures ne sont pas concernées.** Consulter un solde ou un historique passe sans
  preuve. **Masquer un solde est l'affaire de l'application**, pas du serveur — il n'a aucun
  moyen de savoir si la personne regarde l'écran.

> ⚠️ **Le réglage est désactivé en production** (`SECURITY_PIN_REQUIRED=false`), sinon plus
> aucune demande ne passerait tant que l'application n'envoie pas l'en-tête. Dites-le à
> Steve quand votre travail sera prêt : c'est lui qui bascule le réglage, et c'est à ce
> moment-là seulement que la protection prend effet.

## 3. Le travail

### 3.1 Un composant `PinPrompt` réutilisable

Une feuille qui monte du bas, demande les quatre chiffres, appelle `/api/auth/pin/verify` et
rend le `pinToken`. Tout le reste de la fiche s'appuie dessus, écrivez-le en premier.

Gardez le jeton **en mémoire**, avec son heure d'obtention : tant qu'il a moins de 5
minutes, une seconde opération n'a pas à redemander le code. Jamais dans le magasin.

### 3.2 Le code avant chaque opération d'argent

Avant les quinze appels ci-dessus : obtenir le jeton (ou réutiliser celui en mémoire s'il
est encore valide), puis l'envoyer dans `X-Pin-Token`.

Le plus simple est de le faire **une fois pour toutes dans `src/api/client.ts`** : ajouter à
`request()` une option `requiresPin`, et marquer les fonctions concernées dans
`src/api/services.ts`. Ainsi aucun écran ne peut oublier l'en-tête, et un `PIN_REQUIRED`
renvoyé malgré tout (jeton expiré entre-temps) peut redemander le code puis **rejouer la
demande**, comme `request()` le fait déjà pour le renouvellement du jeton de connexion sur
un 401.

### 3.3 Les soldes masqués

Affichés `••••• FCFA` avec une icône œil, **masqués par défaut** :

| Écran | Ce qui est masqué |
|---|---|
| `app/(member)/(tabs)/home.tsx` | épargne, dettes, solde total |
| `app/(member)/(tabs)/payments.tsx` | montants de l'historique |
| `app/(member)/(tabs)/loans.tsx` | capital, reste à rembourser |
| `app/(board)/(tabs)/dashboard.tsx` | les caisses |

Appui sur l'œil → `PinPrompt` → affichage **60 secondes**, ou jusqu'au passage en arrière-plan,
puis retour au masque.

Le code peut être vérifié **en local** ici, par l'empreinte de T4 : il ne s'agit que
d'afficher, et cela doit marcher sans réseau. Les opérations d'argent, elles, passent
toujours par le serveur.

`formatCurrency` (`src/utils/format.ts`) est le seul endroit qui met en forme un montant :
un petit composant `Amount` qui l'enveloppe et gère le masque évitera de toucher huit écrans.

### 3.4 Verrouillage après deux minutes d'inactivité

`src/hooks/useAppLock.ts` verrouille au passage en arrière-plan. Ajoutez un verrouillage
après **2 minutes sans toucher l'écran** — c'est le cas du téléphone posé sur la table, qui
n'est jamais passé en arrière-plan.

## 4. C'est fini quand

- [ ] Téléphone déverrouillé et posé : **impossible de voir un solde** sans saisir le code.
- [ ] Impossible d'envoyer une demande d'argent sans saisir le code.
- [ ] Une demande partie sans `X-Pin-Token` reçoit 401 — essayez-le en désactivant
      volontairement l'en-tête.
- [ ] Un `PIN_REQUIRED` reçu sur un jeton expiré redemande le code et rejoue la demande,
      sans faire perdre la saisie à l'utilisateur.
- [ ] Les soldes se remasquent au bout de 60 secondes et au retour d'arrière-plan.
- [ ] L'application se verrouille après 2 minutes sans y toucher.
- [ ] Les consultations (historique, listes) restent accessibles sans code.

## 5. Référence

`docs/ROUTES-API.md` et `docs/ERREURS-API.md` du dépôt back-end. Le détail de ce que le
filtre accepte ou refuse est dans `PinStepUpFilter.java`, et la liste des quinze routes y
figure en un seul endroit.
