# T7 — Anti-robot : limitation, verrouillage, contrôle Cloudflare

> **Côté serveur : fait** (back-end 1.12.2, en production et vérifié).
> **Côté application : à faire** — c'est surtout de l'affichage.
> Branche : **`equipe/megnijio-lea`**, la vôtre. Remettez-la d'abord sur `main` (`git fetch origin && git reset --hard origin/main`) : elle date de la phase 1 et l'application a été réécrite depuis.
> Taille : petite. Dépend de [T1](T1-messages-et-langage.md) pour les messages.

## 1. Ce que le serveur fait déjà

**Trois mesures, parce qu'une seule ne suffit pas.** Un contrôle anti-robot protège l'écran
de connexion, mais un script n'a pas besoin de l'écran : il appelle l'API directement.

| Mesure | Effet |
|---|---|
| **Limitation** | Au plus 5 tentatives de connexion par minute et par adresse. Au-delà : `429 TOO_MANY_ATTEMPTS`, avec `params.seconds` — le délai à attendre. |
| **Verrouillage** | 5 mots de passe faux consécutifs sur un compte : `423 ACCOUNT_LOCKED` pendant 15 minutes, avec `params.minutes`. Le bon mot de passe ne rouvre pas un compte verrouillé. |
| **Contrôle Cloudflare** | `400 CAPTCHA_REQUIRED` quand il est exigé, `400 CAPTCHA_INVALID` quand Cloudflare le refuse. |

**Vérifié en production** : 12 tentatives simultanées sur un identifiant inexistant donnent
4 réponses `401` puis **8 réponses `429`**.

> Le compteur se recharge progressivement, d'un jeton toutes les douze secondes environ,
> et non d'un bloc à la fin de la minute. Une personne qui se trompe deux fois, réfléchit,
> puis réessaie, n'est donc jamais bloquée — seul un enchaînement rapide l'est.

## 2. Le travail dans l'application

### 2.1 Afficher ces trois refus correctement

C'est l'essentiel de la tâche, et cela se joue dans l'écran de connexion.

- **`TOO_MANY_ATTEMPTS`** — dire le délai (`params.seconds`) et **griser le bouton** le temps
  d'un compte à rebours. Sans cela, la personne réappuie, ce qui ne fait qu'allonger
  l'attente.
- **`ACCOUNT_LOCKED`** — dire les minutes (`params.minutes`) et proposer « Mot de passe
  oublié » : c'est la seule sortie utile. **Ne pas confondre avec `PIN_LOCKED`**, qui
  concerne le code secret (fiche T4) et non la connexion.
- **`CAPTCHA_REQUIRED`** — ouvrir le contrôle (§2.2), puis **rejouer la connexion** avec le
  jeton obtenu, sans faire resaisir le mot de passe.

### 2.2 Le contrôle Cloudflare, dans une vue web

```bash
npx expo install react-native-webview
```

Cloudflare n'accepte que les domaines déclarés : le widget ne peut donc pas être affiché
depuis un fichier local. **Le serveur sert la page**, l'application l'ouvre dans une vue web
et récupère le jeton :

| | |
|---|---|
| Page | `GET /captcha` sur le serveur, publique |
| Retour | la page appelle `window.ReactNativeWebView.postMessage(token)` |
| Envoi | ajouter `captchaToken` au corps de `login-membre` / `login-administration` |

Une chaîne vide signifie que le contrôle a échoué ou expiré : il faut le relancer.

> **Rien n'est exigé aujourd'hui** : aucune clé Cloudflare n'est configurée, et le serveur
> n'exige rien tant qu'il n'en a pas — sans clé, il ne pourrait rien vérifier et refuserait
> tout le monde. La page `/captcha` l'affiche d'ailleurs en toutes lettres. Vous pouvez donc
> écrire et tester le branchement, mais pour le voir fonctionner il faudra que Steve crée
> les deux clés sur `dash.cloudflare.com` (Turnstile, gratuit) en déclarant le domaine du
> serveur, puis règle `SECURITY_CAPTCHA_MODE` sur `after-failure` ou `always`.

Le mode `after-failure` est celui par défaut : le contrôle n'apparaît **qu'après un premier
mot de passe faux**. Un membre qui tape juste du premier coup ne voit jamais de case à
cocher. Prévoyez donc que l'écran puisse le faire apparaître **en cours de route**, et pas
seulement au chargement.

## 3. C'est fini quand

- [ ] Les trois codes affichent un message utile, et non « une erreur est survenue ».
- [ ] Sur `TOO_MANY_ATTEMPTS`, le bouton est grisé le temps annoncé.
- [ ] Sur `ACCOUNT_LOCKED`, « Mot de passe oublié » est proposé.
- [ ] Sur `CAPTCHA_REQUIRED`, le contrôle s'ouvre et la connexion est **rejouée** avec le
      jeton, sans resaisie du mot de passe.
- [ ] Le contrôle peut apparaître après un premier échec, pas seulement au chargement.
- [ ] Essayé avec les clés de test de Cloudflare, qui réussissent ou échouent à volonté.

## 4. Référence

`docs/ERREURS-API.md` pour les codes et leurs paramètres. Le comportement exact est dans
`AuthRateLimitFilter`, `LoginAttemptService` et `CaptchaGuard`, côté serveur.
