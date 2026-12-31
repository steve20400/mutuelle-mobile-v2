# T1 — Un seul fichier pour tous les textes, et un langage sans jargon

> **Côté serveur : fait** (back-end 1.6.0). **Côté application : à faire.**
> Branche : `feat/user-feedback`, à partir de `main` — tâche du chef de groupe.
> Taille : moyenne, mais étalée : **environ 390 textes dans 34 fichiers**. C'est répétitif
> plus que difficile, et ça se fait écran par écran.
> Dépend de **[T0](T0-socle-securite.md)**, qui est faite : `ApiError` porte déjà le `code`
> du serveur, c'est sur lui que repose tout ce qui suit.
>
> Cette fiche prépare directement **T2** (application bilingue) : une fois les textes
> rassemblés dans un fichier, traduire revient à en ajouter un second.

## 1. Pourquoi cette tâche

Deux problèmes, relevés à l'évaluation du 16 décembre.

**Les textes sont éparpillés.** Ils sont écrits en dur dans les écrans. Pour corriger une
faute de frappe ou changer une tournure, il faut retrouver le fichier, modifier du code et
recompiler. Personne du groupe qui n'écrit pas de code ne peut relire ni corriger les
messages de l'application.

**Certains textes parlent de technique à des gens qui n'en ont que faire.** Un membre de la
mutuelle n'a pas à savoir ce qu'est un serveur, ni que l'hébergement est gratuit. Ces
phrases sont à faire disparaître de l'écran :

| Fichier | Texte à retirer ou réécrire |
|---|---|
| `app/(auth)/login.tsx:152-153` | « Le serveur se réveille » / « Il s'endort après 15 minutes sans visite (hébergement gratuit)… » |
| `app/(board)/(tabs)/disbursements.tsx:79` | « …Le back-end contrôle aussi l'éligibilité. » |
| `app/(board)/(tabs)/loans.tsx:80` | « …mais pas quand le serveur gratuit dort. » |
| `src/api/problemDetail.ts:46` | « Données refusées par le serveur. » |
| `src/api/problemDetail.ts:51` | « Le serveur a rencontré une erreur. » |
| `src/api/client.ts:185` | « Le serveur ne s'est pas réveillé après 3 minutes. » |
| `src/api/client.ts:222` | « Le serveur ne répond pas. Il se réveille peut-être (hébergement gratuit)… » |
| `src/api/client.ts:223` | « Impossible de joindre le serveur. » |
| `src/components/common/ServerSetting.tsx` | tout l'écran « Adresse du serveur » (voir §5) |

Le réveil lent s'annonce désormais ainsi : **« Connexion en cours, cela peut prendre une
minute. »** On dit ce qui se passe et combien de temps ça peut durer. On ne dit pas
pourquoi.

## 2. Ce qui est déjà fait côté serveur

Le serveur ne renvoie plus un seul texte écrit dans son code. Les 68 messages qu'il peut
produire vivent dans un fichier unique, `src/main/resources/i18n/messages.properties`, et
suivent déjà les règles d'écriture ci-dessous. Concrètement, pour l'application :

- **chaque erreur porte un `code`** (les 44 codes sont listés dans `docs/ERREURS-API.md` du
  dépôt back-end) et des `params` ; `ApiError` les expose depuis T0 ;
- **aucun état interne n'apparaît dans un texte du serveur** : une valeur comme
  `en_attente` part dans `params`, à l'application de choisir comment la nommer ;
- **aucun message de développeur ne sort** : une règle sans code dédié renvoie un texte
  neutre, le détail restant dans les journaux du serveur ;
- les postes du bureau arrivent nommés (« secrétaire général »), plus `SECRETAIRE_GENERAL`.

**Conséquence pour vous :** vous n'avez pas à traduire ce que le serveur raconte. Vous
traduisez son `code`, et vous ne gardez son `message` que comme dernier recours, si le code
vous est inconnu.

## 3. Les règles d'écriture d'un message

À recopier en tête de `fr.json`, et à appliquer à chaque texte que vous déplacez.

1. **Dire ce qui s'est passé pour la personne, puis ce qu'elle peut faire.**
   « Votre épargne disponible est de 12 000 FCFA. » et non « Montant invalide ».
2. **Jamais de mot technique** : serveur, API, HTTP, back-end, requête, jeton, base de
   données, code d'erreur, hébergement. La règle ESLint du §6 les refusera.
3. **Une action réussie reçoit toujours une confirmation qui dit la suite** :
   « Demande d'épargne de 5 000 FCFA envoyée au trésorier. Vous serez prévenu. »
4. **Une erreur de saisie s'affiche sous le champ concerné**, pas dans une boîte de
   dialogue. Le mécanisme existe déjà : `Input` a une propriété `error`, et `ApiError`
   porte `fieldErrors` depuis T0 (voir `app/(board)/new-member.tsx`, déjà fait).
5. **Pendant un envoi, le bouton passe en « chargement » et ne peut pas être appuyé deux
   fois.**
6. **Pas de valeur interne dans une phrase** : un statut, un identifiant ou un nom de rôle
   se traduit avant d'être affiché.

## 4. Le travail, dans l'ordre

### 4.1 Mettre en place i18next

```bash
npx expo install i18next react-i18next
```

Créer `src/i18n/index.ts` (initialisation, langue `fr` par défaut, pas de détection
automatique pour l'instant — c'est T2 qui l'ajoutera) et l'importer une fois dans
`app/_layout.tsx`.

### 4.2 Créer `src/i18n/locales/fr.json`

Rangé par écran et par type, avec des repères `{{nom}}` :

```json
{
  "common":  { "save": "Enregistrer", "cancel": "Annuler", "retry": "Réessayer" },
  "errors": {
    "AMOUNT_TOO_HIGH": "Le montant ne peut pas dépasser {{max}} FCFA.",
    "NETWORK":         "Pas de connexion. Vérifiez vos données mobiles ou le Wi-Fi.",
    "TIMEOUT":         "La réponse tarde. Réessayez dans un instant.",
    "WAKING":          "Connexion en cours, cela peut prendre une minute."
  },
  "payments": { "savingsSent": "Demande d'épargne de {{amount}} envoyée au trésorier." }
}
```

Sous `errors`, **une clé par code du serveur**. La liste fait foi :
`docs/ERREURS-API.md` du dépôt back-end. Gardez aussi les trois codes maison de
l'application (`RESEAU`, `DELAI_DEPASSE`, `REVEIL`), qui ne viennent pas du serveur.

### 4.3 Traduire le code d'erreur plutôt que d'afficher le message

Dans `src/api/client.ts`, `describeError` renvoie aujourd'hui `error.message`, c'est-à-dire
le texte du serveur. Il doit d'abord chercher `errors.<code>` dans `fr.json`, et ne
retomber sur `error.message` que si la clé n'existe pas — ce qui permet à un serveur plus
récent d'afficher quelque chose de sensé en attendant la mise à jour de l'application.

Même chose pour `defaultMessage` dans `src/api/problemDetail.ts` : ses six phrases
deviennent des clés. **Attention :** ce fichier est volontairement sans dépendance, pour
rester vérifiable en test (`problemDetail.test.mjs`). Ne lui ajoutez pas i18next : faites
plutôt que `defaultMessage` renvoie une clé, et traduisez à l'affichage.

### 4.4 Déplacer les textes des écrans

Écran par écran, remplacer chaque texte par `t('cle')`. Les plus fournis d'abord :
`management.tsx` (49), `account.tsx` (30), `loans.tsx` du bureau (28),
`disbursements.tsx` (26). Profitez-en pour appliquer la règle 3 : beaucoup d'actions
réussies n'affichent aujourd'hui aucune confirmation, ou une confirmation qui ne dit pas
la suite.

## 5. Le réglage « Adresse du serveur »

Il est affiché sous le formulaire de connexion (`app/(auth)/login.tsx:160`). Un membre n'a
rien à y faire, et s'il y touche il ne peut plus se connecter.

Le retirer de l'écran de connexion, mais **ne pas supprimer le composant** : il sert à la
démonstration devant l'enseignante, et aux essais sur un serveur local. Deux solutions, au
choix :

- l'afficher seulement quand `__DEV__` vaut vrai ;
- ou le garder caché derrière **dix appuis successifs sur le logo**, ce qui permet de s'en
  servir sur l'APK de démonstration.

La seconde est préférable : on garde la possibilité de basculer sur un ordinateur portable
le jour de la présentation, sans rien recompiler.

## 6. La règle qui empêche la rechute

```bash
npm install --save-dev eslint-plugin-i18next
```

Activer `i18next/no-literal-string` dans `eslint.config.js`, limitée aux composants
(`app/**`, `src/components/**`). La vérification automatique refusera alors tout texte
écrit en dur dans un écran : sans cette règle, les textes reviendront un par un.

Prévoyez des exceptions pour ce qui n'est pas du texte affiché : noms d'icônes, clés de
test, unités.

## 7. C'est fini quand

- [ ] `src/i18n/locales/fr.json` contient tous les textes visibles, et plus aucun écran
      n'en contient en dur.
- [ ] Chaque code d'erreur de `docs/ERREURS-API.md` a sa clé sous `errors`.
- [ ] `describeError` traduit le code ; le message du serveur n'est qu'un dernier recours.
- [ ] Une recherche de « serveur », « back-end », « HTTP », « hébergement » dans les textes
      affichés ne trouve rien.
- [ ] Le réglage d'adresse n'est plus visible à la connexion, mais reste atteignable pour
      la démonstration.
- [ ] `eslint` passe avec `i18next/no-literal-string` activée.
- [ ] Chaque action réussie affiche une confirmation qui dit ce qui va se passer ensuite.

## 8. Référence

Le catalogue des codes et la forme des erreurs : `docs/ERREURS-API.md` du dépôt back-end.
Les règles d'écriture, telles que le serveur les applique déjà, sont en tête de
`src/main/resources/i18n/messages.properties`.
