# T4 — Le code secret appartient au compte, pas au téléphone

> **Côté serveur : fait** (back-end 1.8.0, en production). **Côté application : à faire.**
> Branche : `feat/account-pin`, à partir de `main` — tâche du chef de groupe.
> Taille : moyenne. Dépend de **[T0](T0-socle-securite.md)**, qui est faite.

## 1. Ce qui ne va pas aujourd'hui

Ouvrez `src/hooks/usePIN.ts` : il tient en vingt lignes, et chacune pose un problème.

```ts
export async function savePIN(pin: string): Promise<void> {
  await storage.write(SECURE_STORE_KEYS.PIN, pin);      // le code en clair
}
export async function verifyPIN(pin: string): Promise<boolean> {
  const stored = await storage.read(SECURE_STORE_KEYS.PIN);
  return stored === pin;                                 // comparé sur le téléphone
}
```

1. **Le code est enregistré en clair.** `SECURE_STORE_KEYS.PIN` vaut `'mutuelle_pin'` et on y
   écrit les quatre chiffres tels quels. Le magasin est chiffré par le système, mais le code
   lui-même n'est pas haché : il n'y a aucune raison de le conserver lisible.
2. **La clé est unique, donc partagée.** Pas d'identifiant de compte dedans. Sur un téléphone
   utilisé par deux personnes, **la seconde déverrouille le compte de la première**.
3. **Le serveur ne le connaît pas.** Changer de téléphone oblige à en choisir un nouveau, et
   rien ne protège une opération sensible côté serveur.

## 2. Ce que le serveur fait maintenant

Le code appartient au compte — membre ou poste du bureau, chacun le sien. Il est haché en
BCrypt, **n'est jamais renvoyé**, et c'est le serveur qui le vérifie. Cinq essais ratés
bloquent le compte un quart d'heure.

Toutes ces routes exigent le jeton de connexion, et **ne disent jamais de quel compte il
s'agit** : il vient du jeton. On ne peut donc pas venir essayer des codes sur le compte d'un
autre.

| Route | Corps | Réponse |
|---|---|---|
| `GET /api/auth/pin/status` | — | `{ "hasPin": true }` |
| `POST /api/auth/pin` | `{ "pin": "4821" }` | `{ "success": true, "message": "…" }` |
| `POST /api/auth/pin/verify` | `{ "pin": "4821" }` | `{ "pinToken": "…", "expiresIn": 300 }` |
| `POST /api/auth/pin/change` | `{ "currentPin": "4821", "newPin": "1937" }` | confirmation |
| `POST /api/auth/pin/reset` | `{ "password": "…", "newPin": "1937" }` | confirmation |

Codes d'erreur à traiter :

| `code` | HTTP | Quand | Ce que l'écran fait |
|---|---|---|---|
| `PIN_INVALID` | 400 | code faux | affiche le message ; `params.remaining` donne les essais restants — **montrez-les** |
| `PIN_LOCKED` | 423 | cinq essais ratés | bloque la saisie ; `params.minutes` donne l'attente ; propose « Code oublié » |
| `PIN_ALREADY_SET` | 409 | création alors qu'un code existe | ne devrait pas arriver : c'est que `/status` n'a pas été lu |
| `PIN_NOT_SET` | 409 | vérification sans code choisi | renvoyer vers la création |
| `VALIDATION_FAILED` | 400 | format | le serveur exige **exactement 4 chiffres** |
| `WRONG_CURRENT_PASSWORD` | 400 | mot de passe faux sur `/reset` | sous le champ mot de passe |

Le code est limité à **quatre chiffres** côté serveur : `PIN_LENGTH` vaut déjà 4 dans
`src/constants/index.ts`, ne le changez pas sans prévenir.

### Le jeton de code (`pinToken`)

`verify` renvoie un jeton valable **5 minutes**, qui prouve qu'un code correct vient d'être
saisi. Il **ne remplace pas le jeton de connexion** et ne donne accès à rien par lui-même :
envoyé en `Authorization`, le serveur répond 401, c'est vérifié automatiquement.

Gardez-le en mémoire (pas dans le magasin), et envoyez-le dans l'en-tête **`X-Pin-Token`**
pour les opérations sensibles des fiches T5 et T11. Tant que ces fiches ne sont pas faites,
récupérez-le quand même : c'est ce qui rendra T5 immédiate.

## 3. Le travail

### 3.1 Réécrire `src/hooks/usePIN.ts`

Les quatre fonctions parlent maintenant au serveur : `hasPin()`, `createPin(pin)`,
`verifyPin(pin)` → `pinToken`, `changePin(current, next)`, `resetPin(password, next)`.
**Supprimer la clé `PIN: 'mutuelle_pin'`** de `SECURE_STORE_KEYS` et tout ce qui l'écrit.

### 3.2 `app/(auth)/pin.tsx`

Après la connexion, appeler `/pin/status` : s'il n'y a pas de code, écran de création (saisi
deux fois) ; sinon, écran de saisie vérifié par le serveur. Afficher les essais restants
donnés par `params.remaining`, et l'attente donnée par `params.minutes` quand le compte est
bloqué.

### 3.3 Le verrouillage au retour dans l'application

`src/hooks/useAppLock.ts` verrouille quand l'application revient au premier plan. **Il doit
continuer de marcher sans réseau** — sinon un membre sans connexion ne peut plus rien ouvrir.

Gardez donc une **empreinte locale, par compte** :

```bash
npx expo install expo-crypto     # pas encore installé
```

- clé `mutuelle_pin_hash_<accountId>` — **l'identifiant du compte dans la clé**, c'est tout
  le problème d'aujourd'hui ;
- valeur : le code haché avec un sel aléatoire (`expo-crypto`), **jamais le code** ;
- rafraîchie à chaque vérification réussie par le serveur ;
- **la déconnexion efface les empreintes et les jetons.**

Le serveur reste la référence : l'empreinte locale ne sert qu'à rouvrir l'application hors
connexion, jamais à autoriser une opération d'argent.

### 3.4 « Mon compte »

- **« Changer le code secret »** : demande l'ancien, puis le nouveau deux fois.
- **« Code secret oublié »** : demande le mot de passe et le nouveau code, **sans
  déconnecter**. C'est aussi ce qui lève un blocage avant la fin des quinze minutes —
  volontairement : la personne prouve autrement qui elle est.

`src/hooks/useAuth.ts` a aujourd'hui un `useForgotPIN()` qui **efface la session et
déconnecte**. Il n'a plus lieu d'être : remplacez-le par un appel à `/pin/reset`.

## 4. C'est fini quand

Les quatre scénarios de la fiche d'origine, à essayer **sur deux téléphones** :

- [ ] A crée son code sur le téléphone 1, se connecte sur le téléphone 2, saisit **le même**.
- [ ] B se connecte ensuite sur le téléphone 1 : on lui demande **son** code, pas celui de A.
- [ ] Cinq erreurs bloquent quinze minutes, et l'écran annonce l'attente.
- [ ] « Code oublié » exige le mot de passe, et lève le blocage.

Et :

- [ ] **Aucun code en clair**, ni en base (c'est déjà le cas côté serveur) ni dans le
      téléphone : `grep -rn "SECURE_STORE_KEYS.PIN" src/ app/` ne renvoie plus rien.
- [ ] Le verrouillage au retour dans l'application marche **en mode avion**.
- [ ] La déconnexion efface l'empreinte locale.
- [ ] Le `pinToken` est récupéré et conservé en mémoire, prêt pour T5.

## 5. Référence

Routes : `docs/ROUTES-API.md`. Codes et messages : `docs/ERREURS-API.md`. Le comportement
du blocage est décrit dans `PinService.java`, côté serveur.
