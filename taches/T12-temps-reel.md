# T12 — Le temps réel, ciblé : les écrans se mettent à jour seuls

> **Côté serveur : fait** (back-end 1.18.0). **Côté application : à faire, et c'est l'essentiel
> du travail.** Branche : `feat/realtime`, à partir de `main`.
> Taille : moyenne. Une bibliothèque à installer, **un seul crochet** à écrire, et un tableau de
> correspondances à recopier.

## 1. Ce qui manquait

Le serveur publiait déjà un flux d'événements. **L'application ne s'y abonnait pas** : pour voir
qu'une demande est arrivée, le trésorier devait tirer l'écran vers le bas ou changer d'onglet.
Sur une mutuelle où le trésorier valide chaque opération, c'est le geste le plus répété de
l'application.

Et le flux avait deux défauts, corrigés côté serveur :

- il envoyait **le même événement à tout le monde** — un membre était réveillé par l'activité des
  soixante autres, et apprenait donc qu'il s'en passait ;
- il ne disait que « quelque chose a bougé du côté des versements », ce qui obligeait à **tout
  recharger**.

## 2. Ce que le serveur fait déjà

### 2.1 Le flux

`GET /api/events/stream?access_token=<jeton>`

**Le jeton est exigé** — un abonnement sans jeton reçoit 401. Il voyage en **paramètre
d'adresse** pour ce seul flux : l'interface `EventSource` des navigateurs ne sait pas envoyer
d'en-tête. `react-native-sse`, elle, sait envoyer `Authorization` ; les deux fonctionnent, et le
paramètre d'adresse reste accepté pour la version web d'un navigateur.

Deux sortes de messages :

| nom de l'événement | contenu |
|---|---|
| `ping` | `ok`, **une fois à l'ouverture** puis toutes les 30 secondes — c'est ce qui garde la connexion ouverte |
| `refresh` | le JSON ci-dessous |

### 2.2 La forme de l'événement

```json
{ "type": "PAYMENT_VALIDATED", "scope": "versements",
  "memberId": "10000000-...", "entityId": "3f2a..." }
```

| champ | à quoi il sert |
|---|---|
| `type` | ce qui vient de se passer, précisément (liste ci-dessous) |
| `scope` | la famille de données concernée : `membres`, `versements`, `sorties`, `prets`, `remboursements`, `exercices`, `parametres`, `all` |
| `memberId` | le membre concerné. **Absent** pour un changement général (exercice, paramètres) |
| `entityId` | l'opération concernée, quand on la connaît |

> **Aucune donnée personnelle, aucun montant ne voyage dans l'événement.** Le téléphone recharge
> ensuite par les routes normales, avec ses propres droits : c'est ce qui garantit qu'il ne verra
> rien de plus que ce à quoi il a droit, même si le flux se trompait de destinataire. Ne cherchez
> donc pas à afficher quoi que ce soit directement depuis l'événement.

Les types : `PAYMENT_REQUESTED`, `PAYMENT_VALIDATED`, `PAYMENT_REFUSED`,
`DISBURSEMENT_REQUESTED`, `DISBURSEMENT_VALIDATED`, `DISBURSEMENT_REFUSED`,
`REPAYMENT_REQUESTED`, `REPAYMENT_VALIDATED`, `REPAYMENT_REFUSED`, et `DATA_CHANGED` pour le
reste.

### 2.3 Qui reçoit quoi

- changement **général** (exercice, paramètres) → tout le monde ;
- changement qui concerne **un membre** → ce membre **et** le bureau, qui a le circuit de
  validation à suivre ;
- changement dont le serveur ne sait pas quel membre il concerne → **le bureau seulement**.

Ce dernier cas est volontairement prudent : mieux vaut un écran de membre qui se rafraîchit une
seconde plus tard, en changeant d'onglet, qu'un membre prévenu de ce qui arrive aux autres. En
pratique, toutes les opérations d'argent portent leur `memberId`.

> **Un seul serveur.** Les abonnements vivent dans la mémoire du serveur. Cela suffit tant qu'une
> seule instance tourne, ce qui est notre cas. Si un jour la mutuelle en fait tourner deux, il
> faudra un relais côté serveur — ce n'est pas un travail d'application.

## 3. Le travail

### 3.1 La bibliothèque

```bash
npm install react-native-sse
```

React Native n'a pas d'`EventSource`. Celle-ci est en JavaScript pur : elle marche dans Expo
**sans configuration native**, donc sans rebuild de l'APK au-delà du prochain.

### 3.2 Un seul crochet, monté une fois

`src/hooks/useRealtime.ts`, monté dans `app/_layout.tsx`. Un seul abonnement pour toute
l'application : un par écran ouvrirait autant de connexions, et le serveur en garde la liste.

Ce qu'il doit faire :

- **se connecter** quand l'application est au premier plan **et** la session ouverte ;
- **se fermer** en arrière-plan — les notifications de la tâche T8 prennent le relais, et une
  connexion ouverte en arrière-plan vide la batterie pour rien ;
- **se reconnecter** avec un délai croissant : 1, 2, 5, 10, 30 secondes, puis 30 secondes
  jusqu'au retour du réseau. Remettez le délai à 1 seconde dès qu'une connexion réussit ;
- **ignorer** les `ping` : ils ne servent qu'à garder la connexion ouverte. Le premier arrive
  **dès l'abonnement** : servez-vous-en pour remettre le délai de reconnexion à 1 seconde, c'est
  la seule confirmation que la connexion est réellement établie.

Utilisez `AppState` d'React Native pour le premier plan, et la présence du jeton pour la session.

> **À la reconnexion, invalidez tout** (`queryClient.invalidateQueries()`). Pendant la coupure,
> des événements ont été perdus : le flux ne les rejoue pas. C'est deux lignes, et cela évite un
> écran qui affiche des chiffres d'il y a dix minutes sans que personne ne s'en doute.

### 3.3 La mise à jour ciblée du cache

À chaque `refresh`, **invalider des clés** de React Query — jamais recharger un écran. Les écrans
affichés se rafraîchissent alors seuls, sans clignotement.

| `scope` reçu | clés à invalider (`src/hooks/useData.ts`) |
|---|---|
| `membres` | `['members']`, `['member', id]`, `['balance', id]`, `['eligibility', ...]` |
| `versements` | `['payments', ...]` (membre, `pending`, `all`), `['member', id]`, `['balance', id]` |
| `sorties` | `['disbursements', ...]` (membre, `all`, `sg`, `tr`), `['loans', ...]`, `['member', id]` |
| `prets` | `['loans', ...]`, `['eligibility', 'loan', id]` |
| `remboursements` | `['repayments', ...]`, `['loans', ...]`, `['balance', id]` |
| `exercices` | `['fiscal-year', 'current']`, `['fiscal-years']`, `['settings']` |
| `parametres` | `['settings']`, `['limits']`, `['aid-settings']` |
| `all` | tout le cache : `invalidateQueries()` sans clé |

Quand l'événement porte un `memberId`, servez-vous-en pour n'invalider que les clés de **ce**
membre : `['member', memberId]` plutôt que toutes les fiches.

## 4. C'est fini quand

Posez **deux téléphones côte à côte**, un membre et le trésorier :

- [ ] le membre envoie une demande d'épargne : elle apparaît chez le trésorier **en moins de deux
      secondes**, sans aucun geste ;
- [ ] le trésorier la valide : le solde du membre change aussitôt sur l'autre téléphone ;
- [ ] un troisième téléphone connecté avec **un autre membre** ne voit rien bouger — c'est
      l'exigence principale de cette tâche ;
- [ ] couper le réseau une minute puis le rendre : l'application se reconnecte seule et les
      écrans sont à jour ;
- [ ] mettre l'application en arrière-plan ferme la connexion ; la ramener au premier plan la
      rouvre.

## 5. Pour essayer

Le flux est en ligne. Le plus simple pour voir ce qui passe, avant d'écrire quoi que ce soit :

```bash
curl -N "https://mutuelle-back-v2.onrender.com/api/events/stream?access_token=VOTRE_JETON"
```

Laissez tourner, faites une opération depuis l'application, et regardez l'événement arriver.
Sans jeton, la même commande renvoie 401 — c'est voulu.

## 6. Référence

- Forme des erreurs et du jeton : `taches/T0-socle-securite.md`.
- Notifications, qui prennent le relais en arrière-plan : `taches/T8-notifications.md`.
- Routes : `docs/ROUTES-API.md` du dépôt serveur, section *Sse*.
