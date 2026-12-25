# T0 — Socle de sécurité : ce qui change dans l'application

> **Côté serveur : fait** (back-end 1.5.0). **Côté application : à faire.**
> Branche à créer : `feat/security-baseline`, à partir de `main`.
> Taille : moyenne. Ne dépend d'aucune autre tâche, et **toutes les autres en dépendent** :
> faites-la avant les fiches T1 et suivantes.

## 1. Pourquoi cette tâche

Jusqu'ici, le serveur acceptait n'importe quelle demande, sans jeton. Trois conséquences
que l'application devait subir :

1. **Les erreurs arrivaient sous trois formes différentes** — du texte brut, un objet
   `{ "success": false, "message": … }`, ou une page d'erreur HTML de Spring. L'application
   ne pouvait donc qu'afficher un texte, et seulement quand il y en avait un. C'est pour
   cela que `src/api/client.ts` contient une fonction `extractMessage` qui essaie plusieurs
   emplacements, et que l'écran de gestion reconnaît une situation en **cherchant des mots
   dans le message**.
2. **Rien ne vérifiait que la demande concernait bien celui qui l'envoyait.** Un membre
   connecté pouvait envoyer une demande d'épargne avec l'identifiant d'un autre membre.
3. **Deux validations simultanées du même versement passaient toutes les deux**, chacune
   écrasant l'autre.

Le serveur corrige les trois. L'application doit maintenant **lire le code d'erreur au lieu
du texte**, et continuer de fonctionner une fois le jeton exigé partout.

## 2. Ce que le serveur fait désormais

### 2.1 Toute erreur a la même forme

Quel que soit le problème, prévu ou non, la réponse est un `ProblemDetail` (RFC 9457),
avec le type `application/problem+json` :

```json
{
  "type": "about:blank",
  "status": 400,
  "detail": "Le montant dépasse 500 000 FCFA.",
  "code": "AMOUNT_TOO_HIGH",
  "params": { "max": 500000 },
  "message": "Le montant dépasse 500 000 FCFA.",
  "path": "/api/sorties/demande-pret"
}
```

| Champ | Ce que vous en faites |
|---|---|
| `code` | **Le champ à lire.** Stable, jamais renommé. C'est lui qui décide du comportement de l'écran, et ce sera la clé des fichiers de messages de la fiche T1. |
| `params` | Les valeurs à insérer dans votre propre texte (`max`, `available`, `expected`, `status`, `reason`, `minutes`…). |
| `message` | Le texte français déjà composé. Affichable tel quel tant que T1 n'est pas faite. |
| `detail` | Le même texte, à l'emplacement prévu par la norme. |
| `status` | Le code HTTP, identique à celui de la réponse. |
| `errors` | **Seulement** avec `VALIDATION_FAILED` : un objet `nom du champ → raison`. À afficher sous le champ concerné. |

Exemple d'une erreur de validation :

```json
{
  "status": 400, "code": "VALIDATION_FAILED",
  "message": "Certains champs sont incorrects.",
  "errors": { "montant": "Le montant du versement doit être supérieur à 0" }
}
```

**Ce qui a disparu :** plus aucune réponse d'erreur en texte brut, plus aucun
`{ "success": false, "message": … }`, plus aucune page HTML. Les réponses de **succès** ne
changent pas : la connexion renvoie toujours `{ success: true, token, refreshToken, data }`.

### 2.2 Un membre ne peut plus agir pour un autre

Sur ces routes, l'identifiant du membre voyage dans le corps de la demande. Le serveur
compare maintenant cet identifiant à celui du jeton ; s'ils diffèrent, il répond **403
`FORBIDDEN_NOT_OWNER`** :

- `POST /api/versements/inscription`, `/solidarite`, `/epargne`
- `POST /api/sorties/demande-pret`, `/demande-retrait`, `/demande-aide`
- `POST /api/remboursements` (le propriétaire de l'emprunt visé)
- `POST /api/sorties/{id}/confirmer-membre` (le destinataire de la sortie)

Les comptes du bureau continuent de passer : leur droit d'agir est contrôlé par leur rôle.
**Une application correcte ne doit jamais provoquer ce code** — s'il apparaît, c'est que
l'écran a envoyé le mauvais identifiant.

### 2.3 Deux validations simultanées : une seule aboutit

Chaque ligne modifiable porte un compteur de version. Si deux personnes du bureau valident
le même versement en même temps, la première réussit et la seconde reçoit **409
`OPERATION_ALREADY_PROCESSED`**.

**Ce n'est pas une faute de l'utilisateur.** L'écran ne doit pas afficher une erreur
alarmante : rechargez la liste et signalez discrètement que l'opération vient d'être
traitée. Le même 409 peut arriver avec `INVALID_STATUS` quand la demande avait déjà changé
d'état : traitez les deux de la même façon.

### 2.4 Le jeton devient obligatoire

Le serveur refuse les routes protégées sans jeton valide, avec la même forme d'erreur :

- jeton absent, expiré ou falsifié → **401 `UNAUTHENTICATED`**
- jeton valide, rôle insuffisant → **403 `FORBIDDEN_ROLE`**

L'application envoie déjà `Authorization: Bearer` (`src/api/client.ts`) et renouvelle déjà
son jeton sur un 401 : **il n'y a rien à construire ici, seulement à vérifier** que chaque
écran fonctionne encore. C'est le point le plus important de cette fiche (voir §5).

## 3. Le catalogue des codes

43 codes. Ceux marqués d'une étoile demandent un comportement particulier, décrit plus haut.

| `code` | HTTP | Message français du serveur |
|---|---|---|
| `FORBIDDEN_NOT_OWNER` | 403 | Cette opération ne concerne pas votre compte. |
| `UNAUTHENTICATED` | 401 | Votre session a expiré. Reconnectez-vous. |
| `INVALID_CREDENTIALS` | 401 | Identifiant ou mot de passe incorrect. |
| `FORBIDDEN_ROLE` | 403 | Votre rôle ne permet pas cette opération. |
| `AMOUNT_TOO_LOW` | 400 | Le montant doit être supérieur à {min} FCFA. |
| `AMOUNT_TOO_HIGH` | 400 | Le montant dépasse {max} FCFA. |
| `AMOUNT_MISMATCH` | 400 | Le montant attendu est exactement {expected} FCFA. |
| `INSUFFICIENT_SAVINGS` | 400 | Votre épargne disponible est de {available} FCFA. |
| `INSUFFICIENT_FUNDS` | 409 | Fonds insuffisants en caisse : {required} FCFA demandés, {available} FCFA disponibles. Réessayez plus tard ou contactez le bureau. |
| `LOAN_NOT_ELIGIBLE` | 400 | Emprunt impossible : {reason} |
| `AID_NOT_ELIGIBLE` | 400 | Demande d'aide impossible : {reason} |
| `OPERATION_ALREADY_PROCESSED` | 409 | Cette opération vient d'être traitée par quelqu'un d'autre. |
| `INVALID_STATUS` | 409 | Opération impossible dans l'état « {status} ». |
| `REGISTRATION_ALREADY_SETTLED` | 409 | L'inscription de ce membre est déjà soldée. |
| `LOAN_ALREADY_REPAID` | 409 | Cet emprunt est déjà remboursé. |
| `LOAN_NOT_DUE` | 409 | Cet emprunt arrive à échéance le {dueDate} : la pénalité ne s'applique pas encore. |
| `CONFIRMATION_NOT_REQUIRED` | 409 | Cette demande n'a pas besoin d'être confirmée. |
| `NO_FISCAL_YEAR` | 409 | Aucun exercice en cours. Opération impossible. |
| `FISCAL_YEAR_ALREADY_OPEN` | 409 | Un exercice est déjà en cours. |
| `FISCAL_YEAR_HAS_ACTIVE_LOANS` | 409 | Des emprunts sont encore non remboursés. |
| `FISCAL_YEAR_CLOSE_HAS_ACTIVE_LOANS` | 409 | Impossible de clôturer l'exercice : des prêts sont en cours. |
| `NO_MEMBERS` | 409 | Aucun membre n'est enregistré dans la mutuelle. |
| `NO_ACTIVE_MEMBERS` | 409 | Aucun membre actif pour répartir les renflouements d'inscription et de solidarité. |
| `SETTINGS_NOT_INITIALIZED` | 409 | Les paramètres généraux n'ont pas encore été enregistrés. |
| `EMAIL_ALREADY_USED` | 409 | L'adresse {email} est déjà utilisée par un autre membre. |
| `AID_TYPE_ALREADY_USED` | 409 | Un type d'aide « {type} » existe déjà. |
| `WRONG_CURRENT_PASSWORD` | 400 | Le mot de passe actuel est incorrect. |
| `PASSWORD_REQUIRED` | 400 | Le mot de passe est obligatoire. |
| `PASSWORD_EMPTY` | 400 | Le nouveau mot de passe ne peut pas être vide. |
| `PIN_INVALID` | 400 | Code secret incorrect. |
| `ACCOUNT_LOCKED` | 423 | Compte verrouillé. Réessayez dans {minutes} minutes. |
| `MEMBER_NOT_FOUND` | 404 | Ce membre n'existe pas. |
| `POSITION_NOT_FOUND` | 404 | Ce poste n'existe pas. |
| `PAYMENT_NOT_FOUND` | 404 | Ce versement n'existe pas. |
| `DISBURSEMENT_NOT_FOUND` | 404 | Cette demande n'existe pas. |
| `LOAN_NOT_FOUND` | 404 | Cet emprunt n'existe pas. |
| `REPAYMENT_NOT_FOUND` | 404 | Ce remboursement n'existe pas. |
| `AID_TYPE_NOT_FOUND` | 404 | Ce type d'aide n'existe pas. |
| `POSITION_VACANT` | 404 | Aucun membre n'occupe ce poste. |
| `VALIDATION_FAILED` | 400 | Certains champs sont incorrects. |
| `MALFORMED_REQUEST` | 400 | La demande est mal formée. |
| `BUSINESS_RULE_VIOLATED` | 400 | Opération impossible. |
| `INTERNAL_ERROR` | 500 | Le serveur a rencontré un problème. Réessayez plus tard. |

Codes à traiter autrement qu'en affichant le message : `OPERATION_ALREADY_PROCESSED` et
`INVALID_STATUS` (recharger, §2.3), `UNAUTHENTICATED` (renouvellement déjà en place),
`FORBIDDEN_NOT_OWNER` (ne doit jamais arriver), `VALIDATION_FAILED` (champ par champ),
`FISCAL_YEAR_HAS_ACTIVE_LOANS` (§4.2). `PIN_INVALID` et `ACCOUNT_LOCKED` existent déjà côté
serveur mais ne servent qu'aux fiches T4 et T7 : ne vous en occupez pas ici.

## 4. Le travail, fichier par fichier

### 4.1 `src/api/client.ts` — lire le code au lieu de le fabriquer

Aujourd'hui, la classe `ApiError` a bien un champ `code`, mais il est toujours rempli avec
`HTTP_<statut>` :

```ts
throw new ApiError(response.status, `HTTP_${response.status}`, extractMessage(responseData, response.status));
```

À faire :

1. Lire `code` dans le corps de la réponse quand il est présent, et ne retomber sur
   `HTTP_<statut>` que s'il manque (serveur plus ancien, erreur de passerelle).
2. Ajouter à `ApiError` un champ `params` (`Record<string, unknown>`) et un champ
   `fieldErrors` (`Record<string, string> | undefined`, alimenté par `errors`).
3. `extractMessage` peut être simplifié : `message` puis `detail` suffisent désormais.
   Gardez le repli sur `defaultMessage(status)` pour les réponses sans corps.
4. Le bloc qui lève `ECHEC_METIER` sur un `{ success: false }` dans une réponse **200** ne
   peut plus se déclencher pour une erreur du serveur. Vérifiez qu'aucun écran n'en dépend
   avant de le retirer.

Gardez les codes maison existants (`RESEAU`, `DELAI_DEPASSE`, `REVEIL`) : ils décrivent des
problèmes de réseau, pas des réponses du serveur.

### 4.2 `app/(board)/(tabs)/management.tsx` — ne plus reconnaître une erreur à son texte

Ligne 64 :

```ts
if (!isApiError(error) || !error.message.includes('non rembours')) return;
```

C'est ce test qui déclenche la question « Ouvrir quand même ? » lorsque le secrétaire
général ouvre un exercice alors que des emprunts courent. Il doit devenir :

```ts
if (!isApiError(error) || error.code !== 'FISCAL_YEAR_HAS_ACTIVE_LOANS') return;
```

> Le message du serveur contient encore les mots « non remboursés », **exprès**, pour que
> l'application continue de fonctionner tant que ce changement n'est pas fait. Ne comptez
> pas dessus : ce texte sera reformulé une fois la fiche appliquée.
>
> Attention à ne pas confondre avec `FISCAL_YEAR_CLOSE_HAS_ACTIVE_LOANS`, qui concerne la
> **clôture** et n'offre aucun passage en force.

### 4.3 `src/lib/queryClient.ts` — le 409 n'est pas une erreur à afficher

Le gestionnaire actuel ne réessaie pas les réponses 4xx et affiche le message. Pour
`OPERATION_ALREADY_PROCESSED` et `INVALID_STATUS`, invalidez plutôt la liste concernée et
affichez un message neutre (« Cette opération vient d'être traitée »).

### 4.4 Les écrans qui envoient un identifiant de membre

Vérifiez que chacun envoie bien l'identifiant du **membre connecté**, lu dans le magasin de
session, et jamais un identifiant conservé d'un écran précédent : `app/(member)/registration.tsx`,
`app/(member)/(tabs)/payments.tsx`, `app/(member)/(tabs)/loans.tsx`,
`app/(member)/(tabs)/requests.tsx`. Un `FORBIDDEN_NOT_OWNER` en essai signale exactement ce
défaut.

## 5. L'essai à faire absolument

**C'est la partie la plus importante de la fiche.** Le serveur en ligne n'exige pas encore
le jeton : la bascule attend que l'application soit vérifiée. Si un écran cesse de marcher
après la bascule, l'application devient inutilisable pour les vrais membres.

Parcourez l'application entière, connecté, et vérifiez qu'aucun écran ne renvoie 401 ou 403 :

- connexion d'un membre, puis d'un compte du bureau ;
- activation d'un compte et changement de mot de passe ;
- écran d'accueil, soldes, historique des versements ;
- demandes : inscription, solidarité, épargne, prêt, retrait, aide ;
- côté bureau : listes en attente, validations, refus, création d'un membre, fiche d'un
  membre, paramètres, ouverture et clôture d'exercice ;
- le flux temps réel, s'il est branché (fiche T12) ;
- « Mon compte », et la version Windows.

### Comment essayer sans accès au back-end

Vous n'avez pas besoin du dépôt du serveur. Deux possibilités :

1. **Le serveur en ligne** : `https://mutuelle-back-v2.onrender.com`, déjà dans
   `.env.production`. C'est l'hébergement gratuit : la première requête peut mettre jusqu'à
   deux minutes à réveiller le serveur, l'application gère déjà cette attente.
2. **Forcer le jeton sans toucher au serveur** : impossible depuis l'application seule. Pour
   essayer le comportement « jeton exigé », demandez à Steve de basculer la variable sur un
   serveur d'essai, ou appelez les routes avec un jeton volontairement faux (en-tête
   `Authorization: Bearer faux`) : vous devez recevoir `401 UNAUTHENTICATED` avec la forme
   décrite au §2.1, et l'application doit vous renvoyer proprement à l'écran de connexion.

**Les comptes d'essai** ne sont pas dans ce dépôt, qui est public : la liste est dans
`comptes_de_test.pdf`, demandez-la à Steve. N'écrivez jamais un mot de passe ni une adresse
courriel de camarade dans un fichier du dépôt.

## 6. C'est fini quand

- [ ] `ApiError` porte le `code` du serveur, ses `params` et, le cas échéant, ses `fieldErrors`.
- [ ] Plus aucun écran ne reconnaît une situation en cherchant des mots dans un message
      (`management.tsx` corrigé ; `grep -rn "message.includes" src/ app/` ne renvoie rien).
- [ ] Un 409 `OPERATION_ALREADY_PROCESSED` recharge la liste et n'affiche pas d'erreur alarmante.
- [ ] Les erreurs de validation s'affichent sous le champ concerné, pas en message global.
- [ ] **Toute l'application a été parcourue sans aucun 401 ni 403 inattendu**, sur Android et
      sur la version Windows.
- [ ] Le workflow `verifier.yml` est vert sur votre branche.

## 7. Référence

Le catalogue complet, avec les règles tenues par le serveur, est maintenu dans le dépôt du
back-end : `docs/ERREURS-API.md`. En cas de doute entre cette fiche et ce fichier, c'est ce
fichier qui fait foi — il est produit à partir du code.
