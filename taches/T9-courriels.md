# T9 — Vérifier son adresse courriel

> **Côté serveur : fait** (back-end 1.14.0, **en production et prouvé de bout en bout** le
> 27/12 : code envoyé par Brevo, reçu, saisi, adresse confirmée).
> **Côté application : à faire.** Branche : **`equipe/atagoud-daniella`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : petite — deux écrans. L'essentiel du travail était côté serveur.

## 1. Pourquoi on vérifie les adresses

Sur les **61 vrais membres, 42 ont une adresse fictive** en `@mutuelle.com`, saisie pour
remplir le formulaire. Si le serveur leur écrit, les messageries rejettent nos envois en
masse et la réputation de l'adresse d'expédition est abîmée **durablement** — ensuite, même
les courriels légitimes finissent dans les indésirables.

D'où la règle que le serveur applique : **tant qu'une adresse n'est pas vérifiée, rien
d'autre que le code de vérification n'y est envoyé.**

## 2. Ce que le serveur fait déjà

| | |
|---|---|
| `POST /api/auth/email/send-code` | envoie un code à six chiffres à l'adresse du compte connecté |
| `POST /api/auth/email/verify` | `{ "code": "123456" }` |

Le code vaut **dix minutes**, n'accepte que **cinq essais**, et n'est conservé qu'en
empreinte — il n'est **jamais** renvoyé par l'API, uniquement par courriel. En redemander un
remplace le précédent.

Les deux routes portent sur le compte du jeton : on ne vérifie pas l'adresse de quelqu'un
d'autre.

### Les codes d'erreur

| `code` | Ce que l'écran fait |
|---|---|
| `CODE_INVALID` | affiche le message ; `params.remaining` donne les essais restants — **montrez-les** |
| `CODE_EXPIRED` | propose « Renvoyer un code » |
| `CODE_TOO_MANY_ATTEMPTS` | même chose : il faut repartir d'un code neuf |
| `CODE_NOT_REQUESTED` | aucun code en attente ; renvoyer vers la demande |
| `EMAIL_ALREADY_VERIFIED` | ne devrait pas arriver : masquez le bandeau |
| `VALIDATION_FAILED` | le serveur exige **exactement six chiffres** |

Le champ **`courrielVerifie`** est déjà dans la fiche du membre renvoyée par l'API : c'est
lui qui décide d'afficher le bandeau ou non.

## 3. Le travail

### 3.1 Un bandeau sur l'accueil

Sur `app/(member)/(tabs)/home.tsx`, tant que `courrielVerifie` est faux :

> **Vérifiez votre adresse** — nous ne pouvons rien vous envoyer tant qu'elle n'est pas
> confirmée. *[Vérifier maintenant]*

Discret mais visible. Ce n'est pas une erreur : la personne n'a rien fait de mal.

### 3.2 L'écran de saisie

Six cases, clavier numérique, et un bouton « Renvoyer un code » **grisé pendant 60 secondes**
après chaque envoi — sans ce délai, on appuie trois fois, on reçoit trois courriels dont deux
périmés, et plus personne ne sait quel code saisir.

Affichez les essais restants à chaque refus : sinon la personne découvre qu'elle est bloquée
sans comprendre pourquoi.

### 3.3 Prévenir pour les indésirables

L'expéditeur est une adresse Gmail, faute de nom de domaine propre à la mutuelle. Une partie
des messages atterrira dans les spams — **c'est constaté, pas théorique**. Écrivez-le sous le
champ de saisie : c'est la première question qu'on vous posera.

## 4. C'est fini quand

- [ ] Le bandeau apparaît quand l'adresse n'est pas vérifiée, et disparaît après.
- [ ] Le code reçu est accepté ; l'adresse passe à vérifiée.
- [ ] Un code faux affiche les essais restants.
- [ ] Un code expiré propose d'en renvoyer un.
- [ ] « Renvoyer » est grisé une minute après chaque envoi.
- [ ] La mention sur les indésirables est visible.

## 5. Ce qu'il faut savoir sur l'envoi réel

Le serveur **n'envoie pas par SMTP** : l'hébergeur bloque ces ports depuis septembre 2025.
Il passe par l'API de Brevo. Tant qu'aucune clé n'est configurée, les courriels sont
seulement consignés dans les journaux et **tout le parcours fonctionne quand même** — vous
pouvez donc écrire et essayer les deux écrans sans rien attendre.

Pendant les essais, une liste blanche (`MAIL_ALLOWED_RECIPIENTS`) empêche tout envoi vers une
adresse qui n'y figure pas. Si vous testez avec un compte dont l'adresse n'y est pas, l'API
répondra `success` mais **rien ne partira** : c'est voulu, c'est le garde-fou qui protège les
42 adresses fictives. Demandez à Steve d'ajouter la vôtre.

## 6. Référence

`docs/ERREURS-API.md` pour les codes. Les textes du courriel sont dans
`i18n/messages.properties` du dépôt back-end, sous `mail.code.*` — c'est là qu'on les
reformule, pas dans le modèle HTML.
