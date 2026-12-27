# T11 — Trois niveaux de sécurité, et le reçu après chaque opération

> **Côté serveur : fait** (back-end 1.17.0), **mais le code reçu par courriel est encore
> éteint** : `SECURITY_OTP_REQUIRED=false` en production, le temps que l'application sache
> envoyer l'en-tête. Voir § 6.
> **Côté application : à faire.** Branche : `feat/transaction-security`, à partir de `main`.
> Taille : moyenne. L'essentiel tient dans **une seule fonction du client HTTP** (§ 3) ; le
> reste est de l'affichage.

## 1. La question à laquelle cette tâche répond

En évaluation : *« à quoi sert le courriel si l'argent est déjà parti ? »*

Réponse : à rien, et c'est pourquoi il n'arrive plus après. Une vérification ne vaut que
**avant** que l'argent bouge. Les opérations portent donc maintenant un **niveau**, déclaré
dans le code du serveur à côté de l'opération elle-même, et exigé avant que la demande
n'atteigne quoi que ce soit.

| Niveau | Opérations | Ce que le serveur exige |
|---|---|---|
| 1 | consulter son compte, ses listes, changer de langue | la session, rien de plus |
| 2 | épargne, solidarité, inscription, remboursement, validations courantes du bureau | `X-Pin-Token` (déjà en place, fiche T5) |
| 3 | **retrait, prêt, aide**, validation d'une sortie par le trésorier, changement d'adresse ou de téléphone, **et toute opération au-dessus du seuil** | `X-Pin-Token` **et** `X-Otp-Code` |

Et **après** l'opération, le membre reçoit un reçu par courriel portant un lien « Ce n'est pas
moi ». Ce lien est entièrement servi par le serveur : **il n'y a rien à faire côté
application** (§ 5).

## 2. Ce que le serveur fait déjà

### 2.1 Le code de confirmation

| | |
|---|---|
| `POST /api/auth/otp/send-code` | envoie un code à six chiffres à l'adresse du compte |
| en-tête `X-Otp-Code: 123456` | à joindre à l'opération elle-même |

Mêmes règles que les autres codes : **dix minutes**, **cinq essais**, **trois demandes par
heure**, jamais renvoyé par l'API. En redemander un annule le précédent.

> **Le code n'est consommé que si l'opération réussit.** Si elle est refusée pour une règle
> métier — montant hors des bornes, caisse insuffisante — le code **reste valable** : inutile
> d'en redemander un. Corrigez le montant et renvoyez la demande avec le même code.

### 2.2 Le seuil

`GET /api/parametres` renvoie `seuilOperationSensible` (100 000 FCFA au départ). Au-dessus de
ce montant, **n'importe quelle** opération passe au niveau 3, même une épargne. Le secrétaire
général le change dans Paramètres (`PUT /api/parametres`).

Servez-vous-en pour prévenir **avant** l'envoi : « Au-dessus de 100 000 FCFA, un code vous sera
demandé. » Cela évite un aller-retour, mais ne remplace pas le refus du serveur — le seuil peut
changer entre deux écrans.

### 2.3 Les comptes sans adresse confirmée en sont dispensés

42 des 61 membres ont une adresse fictive (fiche T9) : leur réclamer un code qu'ils ne peuvent
pas recevoir reviendrait à leur interdire tout retrait. Le serveur ne l'exige donc **que** des
comptes dont l'adresse est confirmée. La protection s'allume compte par compte, exactement
comme celle du code secret s'allume à mesure que les membres en choisissent un.

Conséquence pour l'écran : si `otp/send-code` répond `EMAIL_NOT_VERIFIED`, c'est que le compte
n'est pas concerné — ce cas ne devrait pas arriver, puisque le serveur n'aurait pas réclamé de
code. S'il arrive, renvoyez vers l'écran de vérification d'adresse (fiche T9).

### 2.4 Les codes d'erreur

| `code` | Ce que l'écran fait |
|---|---|
| `PIN_REQUIRED` | déjà traité (fiche T5) : demander le code secret, recommencer |
| `OTP_REQUIRED` | **nouveau** : demander un code par courriel, puis recommencer (§ 3) |
| `CODE_INVALID` | code faux ; `params.remaining` donne les essais restants — **montrez-les** |
| `CODE_EXPIRED` / `CODE_TOO_MANY_ATTEMPTS` | proposer « Renvoyer un code » |
| `TOO_MANY_CODE_REQUESTS` | `params.minutes` ; inviter à utiliser le dernier code reçu |
| `ACCOUNT_BLOCKED` | à la connexion : compte bloqué après une opération contestée (§ 4) |
| `SESSION_REVOKED` | déjà traité (fiche T10) : retour à la connexion, en disant pourquoi |
| `FORBIDDEN_ROLE` | **changement d'ordre** : le rôle est vérifié *avant* le code secret. Une route interdite renvoie maintenant 403, et non plus 401 |

## 3. Le travail principal : une étape de plus dans le client HTTP

`src/api/client.ts` sait déjà rattraper `PIN_REQUIRED` (fiche T5). Le traitement de
`OTP_REQUIRED` est le même, avec une étape de plus :

1. la demande revient en **401** avec `code: "OTP_REQUIRED"` ;
2. appeler `POST /api/auth/otp/send-code` ;
3. ouvrir une feuille « Entrez le code reçu par courriel » (six cases, clavier numérique,
   collage accepté — le membre fera un copier-coller depuis sa messagerie) ;
4. **rejouer la demande d'origine**, à l'identique, avec `X-Otp-Code` en plus de
   `X-Pin-Token` ;
5. sur `CODE_INVALID`, garder la feuille ouverte et afficher les essais restants.

Écrivez-le **une fois**, à côté du traitement du code secret, et non dans chaque écran : toute
opération peut y avoir droit, y compris une épargne de 1 000 FCFA le jour où l'assemblée baisse
le seuil.

Ajoutez à `src/api/errorCodes.ts` :

```ts
otpRequired: 'OTP_REQUIRED',
accountBlocked: 'ACCOUNT_BLOCKED',
```

> **Gardez le corps de la demande d'origine.** La fonction qui rejoue doit renvoyer exactement
> le même corps : le serveur a refusé **avant** de le lire, rien n'a été enregistré, et le
> montant doit arriver inchangé.

## 4. Le compte bloqué

Quand un membre signale une opération qu'il n'a pas faite **et qu'elle était déjà exécutée**,
le serveur **bloque son compte** et **ferme ses sessions**. Le membre ne peut plus se
connecter : `ACCOUNT_BLOCKED` (423).

- à la connexion : afficher le message du serveur, **sans** proposer de réessayer — aucun délai
  ne lève ce blocage, contrairement au verrouillage après cinq mots de passe faux ;
- si l'application était ouverte : la demande suivante renvoie `SESSION_REVOKED`, déjà traité
  (fiche T10).

**Côté bureau** : un bouton « Débloquer le compte » sur la fiche du membre,
`POST /api/membres/{id}/debloquer`, visible du **trésorier et du président seulement** — ce sont
eux que la contestation prévient. Le membre a `compteBloque`, `dateBlocage` et `raisonBlocage`
dans sa fiche : affichez-les, c'est l'information dont le bureau a besoin pour traiter.

## 5. Le reçu et le lien « Ce n'est pas moi » : rien à faire

Après chaque opération, le serveur envoie au membre un reçu par courriel, portant un lien. La
page de ce lien est servie par le serveur (`/pas-moi/...`), en français ou en anglais selon la
langue du membre. Elle demande une confirmation, puis :

- **opération encore en attente** (le cas presque toujours, puisque le trésorier valide) : elle
  est **annulée** avant que l'argent ne bouge ;
- **opération déjà exécutée** : le compte est bloqué et le bureau prévenu. La page ne promet
  **jamais** un remboursement — la mutuelle ne peut pas rendre un argent sorti de la caisse.

Le lien vaut vingt-quatre heures et ne sert qu'une fois.

**Ce qu'il y a à faire côté application** : rien sur cette page. Mais deux notifications
nouvelles arrivent (fiche T8) et il faut leur donner un libellé et un écran :

| Type | Destinataire | Écran à ouvrir |
|---|---|---|
| `OPERATION_CONTESTEE` | trésorier et président | `/(board)/(tabs)/payments` |
| `COMPTE_BLOQUE` | le membre | `/account` |

## 6. Ce qui n'est pas encore allumé

`SECURITY_OTP_REQUIRED` est à **false** en production : les opérations de niveau 3 passent
aujourd'hui avec le seul code secret. C'est volontaire, et c'est la même méthode qu'aux
tâches T0, T4 et T5 — le serveur sait faire, le réglage attend que l'application suive. Sinon
plus aucun retrait, prêt ni aide ne pourrait être demandé depuis l'APK déjà installée.

**Prévenez quand votre partie est prête** : le réglage se bascule en une ligne, et les
vérifications automatiques du serveur tournent déjà avec le code exigé.

## 7. C'est fini quand

- [ ] une demande de retrait est **impossible** sans le code secret *et* le code reçu par
      courriel (réglage allumé) ;
- [ ] une épargne au-dessus du seuil demande elle aussi le code, sans qu'aucun écran n'ait été
      modifié pour elle — c'est le signe que le traitement est bien dans le client HTTP et non
      dans les écrans ;
- [ ] un code faux garde la feuille ouverte et affiche les essais restants ;
- [ ] un montant refusé par une règle métier **ne consomme pas** le code : corriger le montant
      et renvoyer suffit ;
- [ ] un compte bloqué affiche une explication à la connexion, sans bouton « réessayer » ;
- [ ] le trésorier peut débloquer un compte depuis la fiche du membre, le secrétaire général
      non.

## 8. Pour essayer

Le serveur de production a le réglage éteint : vous ne verrez donc pas `OTP_REQUIRED` en
appelant l'API en ligne. Deux façons d'essayer quand même :

1. demander au responsable du serveur d'allumer `SECURITY_OTP_REQUIRED` le temps d'une séance
   (il faut un compte dont l'adresse est confirmée, sinon le code n'est pas exigé) ;
2. travailler l'écran à partir d'une réponse simulée : `OTP_REQUIRED` est un 401 avec un `code`,
   exactement de la même forme que `PIN_REQUIRED` que vous traitez déjà.

## 9. Référence

- Routes : `docs/ROUTES-API.md` du dépôt serveur, section *Auth* et *Membre*.
- Codes d'erreur et messages, français et anglais : `docs/ERREURS-API.md`.
- Code secret et en-tête `X-Pin-Token` : `taches/T5-soldes-et-code-avant-operation.md`.
- Codes à six chiffres et adresses confirmées : `taches/T9-courriels.md`.
- Sessions fermées et `SESSION_REVOKED` : `taches/T10-mots-de-passe.md`.
- Notifications et leurs types : `taches/T8-notifications.md`.
