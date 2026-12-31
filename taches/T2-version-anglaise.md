# T2 — Application bilingue français / anglais

> **Côté serveur : fait** (back-end 1.7.0). **Côté application : à faire.**
> Branche : `feat/english-version`, à partir de `main` — tâche du chef de groupe.
> Taille : la plus grosse des fiches, mais sans difficulté : c'est de la traduction et de
> la relecture. **Faire [T1](T1-messages-et-langage.md) d'abord** — sans le fichier unique
> de textes, cette tâche est impossible ; avec lui, elle revient à en écrire un second.

## 1. Ce que le serveur sait déjà faire

- Ses **68 messages existent en anglais** (`messages_en.properties`), écrits dans le
  registre d'une application bancaire et non traduits mot à mot.
- Il **choisit la langue de sa réponse d'après l'en-tête `Accept-Language`** de chaque
  demande. Envoyez `fr` ou `en` et vous recevez la bonne langue. Une autre langue donne du
  français entier, jamais un mélange.
- Le **code d'erreur ne change pas d'une langue à l'autre** : `MEMBER_NOT_FOUND` reste
  `MEMBER_NOT_FOUND`. C'est toujours lui que vous lisez ; la langue ne concerne que le
  texte de secours.
- Il retient la **langue préférée du compte**, pour les courriels et les notifications qui
  partent sans qu'aucune demande soit en cours (fiches T8 et T9).

Vocabulaire retenu côté serveur, à reprendre tel quel pour rester cohérent :

| français | anglais |
|---|---|
| inscription | membership fee |
| solidarité | solidarity fund |
| épargne | savings |
| versement | payment |
| sortie | disbursement |
| prêt / emprunt | loan |
| remboursement | repayment |
| exercice | financial year |
| bureau | committee |
| secrétaire général | general secretary |
| trésorier | treasurer |
| commissaire aux comptes | auditor |

## 2. Le travail

### 2.1 Envoyer la langue à chaque demande

Dans `src/api/client.ts`, la fonction `request` compose ses en-têtes autour de la ligne 200.
Ajouter `Accept-Language` avec la langue courante d'i18next. C'est tout ce qu'il faut pour
que les messages du serveur arrivent traduits.

### 2.2 `src/i18n/locales/en.json`

Exactement les mêmes clés que `fr.json`, pas une de plus, pas une de moins. Écrivez
l'anglais d'une application bancaire : « Pending approval », « Loan repayment »,
« Solidarity fund contribution ». Pas de traduction mot à mot du français.

### 2.3 Choisir la langue au premier lancement, et la retenir

```bash
npx expo install expo-localization
```

Au premier lancement, prendre la langue du téléphone si c'est le français ou l'anglais,
**français sinon**. Ajouter un choix « Langue » dans `app/account.tsx`, enregistrer la
langue retenue (`expo-secure-store`, déjà utilisé par `src/lib/storage.ts`) et la relire au
démarrage.

Quand la personne change de langue, prévenir aussi le serveur :
`POST /api/membres/{id}/langue` avec `{"langue":"en"}`. Il répond la fiche du membre mise à
jour (`languePreferee`). Sans cet appel, les futurs courriels partiraient en français.

| | |
|---|---|
| Route | `POST /api/membres/{membreId}/langue` |
| Corps | `{ "langue": "fr" }` ou `{ "langue": "en" }` |
| En-tête | `Authorization: Bearer <jeton>` |
| Réponse | `200` + la fiche du membre, champ `languePreferee` |
| Erreurs | `400 VALIDATION_FAILED` (langue absente de la liste), `403 FORBIDDEN_NOT_OWNER` (ce n'est pas votre compte) |

Le champ `languePreferee` est déjà présent dans toute fiche de membre renvoyée par le
serveur : vous pouvez l'utiliser pour retrouver son choix sur un nouveau téléphone.

### 2.4 Tout traduire, sans rien oublier

Au-delà des écrans : les **onglets**, les **boutons**, les **toasts**, les **boîtes de
confirmation**, les **écrans de code secret et de verrouillage**, les **notifications
locales**, et surtout :

- **`src/utils/labels.ts`** — c'est le fichier qu'on oublie. Il contient `ROLE_LABELS`,
  `ROLE_SUMMARIES`, `PAYMENT_REASON_LABELS` et les fonctions `paymentChip`,
  `disbursementChip`, `repaymentChip`, `loanChip`, qui fabriquent les libellés des statuts
  affichés partout. Ces fonctions doivent recevoir `t`, ou renvoyer des clés.
- **`src/utils/format.ts`** — `'fr-FR'` y est écrit en dur **trois fois** (lignes 2, 11 et
  20 : montants, dates, dates courtes). Ces trois appels doivent suivre la langue courante,
  sinon une application en anglais affichera encore « 12 janv. 2027 ».

### 2.5 Ce qui ne se traduit jamais

Les noms des personnes, les motifs et commentaires saisis par les utilisateurs, et le nom
de la mutuelle. Si un texte vient de la base de données, il reste tel quel.

### 2.6 Le contrôle automatique

Écrire `scripts/check-translations.mjs`, lancé par `verify.yml`, qui échoue si :

- une clé existe dans une langue et pas dans l'autre ;
- une valeur anglaise est **identique** à la française (signe d'une ligne jamais traduite) ;
- les repères `{{nom}}` ne correspondent pas entre les deux langues.

> Le même contrôle existe déjà côté serveur (`scripts/list-error-codes.py`) et les trois
> cas y sont vérifiés : inspirez-vous-en, la logique est la même. L'espagnol s'ajoutera
> plus tard en déposant `es.json`, sans toucher au script.

## 3. Relecture

**La traduction est relue par quelqu'un du groupe à l'aise en anglais**, écran par écran.
Une traduction automatique se repère immédiatement et ferait mauvais effet devant
l'enseignante. Les mots du tableau du §1 ne se discutent pas : ils doivent coller à ceux du
serveur, sinon l'application dira « savings » là où un courriel dira autre chose.

## 4. C'est fini quand

- [ ] `en.json` a exactement les mêmes clés que `fr.json`.
- [ ] `Accept-Language` part à chaque demande, et les messages du serveur arrivent traduits.
- [ ] On passe toute l'application en anglais depuis « Mon compte », on parcourt **chaque
      écran des trois rôles** (membre, bureau, poste) et **on ne voit plus un mot de
      français**, hormis les données saisies par les gens.
- [ ] Montants et dates suivent la langue (les trois `'fr-FR'` de `format.ts` ont disparu).
- [ ] Les libellés de statut de `labels.ts` sont traduits.
- [ ] Le choix de langue survit à la fermeture de l'application, et le serveur le connaît.
- [ ] `scripts/check-translations.mjs` passe en vérification automatique.
- [ ] La traduction a été relue par une personne du groupe, pas seulement produite.

## 5. Référence

Les textes anglais du serveur, et le vocabulaire retenu, sont dans
`src/main/resources/i18n/messages_en.properties` du dépôt back-end — son en-tête explique
les choix de traduction. Le catalogue des codes est dans `docs/ERREURS-API.md`.
