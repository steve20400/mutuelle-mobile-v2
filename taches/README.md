# Tâches côté application — ce qu'il reste à brancher

Le back-end est traité tâche par tâche, dans l'ordre des fiches du document
**« Mutuelle ENSPY — tâches après évaluation »** (18 fiches, T0 à T17). Chaque fois
qu'une tâche est terminée côté serveur et qu'elle demande un travail dans
l'application, une fiche est déposée ici.

La fiche T0 fait exception : sa partie application a été faite en même temps que le serveur,
parce que tout le reste en dépend. Elle reste à lire comme **référence du contrat des erreurs**,
sur lequel les fiches suivantes s'appuient.

**Comment s'en servir.** On vous confie une tâche : ouvrez son fichier et suivez-le.
Il contient tout ce dont vous avez besoin — les routes, le format exact des
réponses, les codes d'erreur, les fichiers à modifier, comment essayer sans accès
au serveur, et à quoi on reconnaît que c'est fini. **Vous n'avez pas besoin
d'accéder au dépôt du back-end** : s'il manque quelque chose, c'est un défaut de
la fiche, dites-le plutôt que de deviner.

| Fiche | Sujet | Côté serveur | Travail dans l'application |
|---|---|---|---|
| [T0](T0-socle-securite.md) | Jetons obligatoires, contrôle de propriété, verrous, erreurs normalisées | fait (back-end 1.5.0) | fait (mobile 2.5.0) — reste le parcours sur téléphone |
| [T1](T1-messages-et-langage.md) | Un seul fichier pour tous les textes, et un langage sans jargon | fait (back-end 1.6.0) | **à faire** |
| [T2](T2-version-anglaise.md) | Application bilingue français / anglais | fait (back-end 1.7.0) | **à faire, après T1** |
| [T3](T3-themes.md) | Thème ENSPY adouci et choix de l'apparence | *rien à faire* | **à faire** (indépendante) |
| [T4](T4-code-secret.md) | Le code secret appartient au compte, pas au téléphone | fait (back-end 1.8.0) | **à faire** |
| [T5](T5-soldes-et-code-avant-operation.md) | Soldes masqués et code secret avant chaque opération d'argent | fait (back-end 1.9.0, réglage désactivé) | **à faire, après T4** |
| [T6](T6-montants.md) | Bornes des montants et saisie contrôlée | fait (back-end 1.10.0) | **à faire** (indépendante) |
| [T7](T7-anti-robot.md) | Anti-robot : limitation, verrouillage, contrôle Cloudflare | fait (back-end 1.12.2) | **à faire** |
| [T8](T8-notifications.md) | Notifications : centre, sons, rappels | fait (back-end 1.13.0) | **à faire** (la plus grosse) |
| [T9](T9-courriels.md) | Vérifier son adresse courriel | fait (back-end 1.14.0) | **à faire** (petite) |
| [T10](T10-mots-de-passe.md) | Changer son mot de passe, et le retrouver quand il est oublié | fait (back-end 1.15.0) | **à faire** (moyenne) |
| [T11](T11-niveaux-de-securite.md) | Trois niveaux de sécurité, et le reçu après chaque opération | fait (back-end 1.17.0, code par courriel encore éteint) | **à faire** (moyenne) |
| [T12](T12-temps-reel.md) | Le temps réel, ciblé : les écrans se mettent à jour seuls | fait (back-end 1.18.0) | **à faire** (l'essentiel du travail) |
| [T13](T13-journal.md) | Le journal : qui a fait quoi | fait (back-end 1.19.0) | **à faire** (moyenne) |
| [T14](T14-assistant.md) | L'assistant qui guide dans l'application | fait (back-end 1.20.0, sans clé de fournisseur) | **à faire** (moyenne) |
| [T15](T15-annulation-et-motifs.md) | Annuler sa demande, et savoir pourquoi elle est refusée | fait (back-end 1.21.0) | **à faire** (petite) + diagrammes et tests, en groupe |
| [T17](T17-ecran-android.md) | L'écran Android : boutons du téléphone et applications récentes | sans objet (tâche mobile) | partie A faite, **partie B à faire** |
| [T18](T18-inscription-par-lien.md) | Inscription par lien : chacun remplit sa propre fiche | fait (back-end 1.22.0) | **à faire** (moyenne) |
| [T19](T19-moyen-de-paiement.md) | Mobile Money **ou** espèces : le choix, à chaque opération | fait (back-end 1.23.0) | **à faire** (petite) |
| [T20](T20-compte-desactive.md) | Compte désactivé, jamais supprimé | fait (back-end 1.23.0) | **à faire** (petite) |
| [T16](T16-mobile-money.md) | Payer par Mobile Money — « demande acceptée » n'est pas « payé » | fait (back-end 1.24.0) | **à faire** (moyenne) |

## Règles communes à toutes les fiches

1. **Chacun travaille sur la branche à son nom** — `equipe/<nom-prenom>`, elle existe déjà et
   la fiche la rappelle. **Remettez-la d'abord sur `main`** :
   `git fetch origin && git reset --hard origin/main`. Ces branches datent de la phase 1 et
   l'application a été réécrite depuis : sans cela vous modifieriez du code qui n'existe plus.
   Les fusions vers `main` sont faites par le chef de groupe. Ses propres tâches, elles, suivent
   le format `feat/<sujet>` indiqué dans leurs fiches.
2. **Les identifiants en anglais** pour tout ce que nous écrivons : variables,
   fonctions, fichiers, clés. Restent en français les routes, les champs JSON du
   serveur et les textes affichés à l'utilisateur.
3. **Aucune adresse de serveur dans le code** : elles vivent dans les fichiers `.env`
   (`EXPO_PUBLIC_API_URLS`).
4. **Pas de mot de passe ni d'adresse courriel d'un camarade dans le dépôt** : il est
   public.
5. **Les compilations tournent sur GitHub Actions**, pas sur votre machine : poussez
   votre branche et lisez les annotations du workflow `verifier.yml`.
6. Une fonctionnalité n'est finie que lorsqu'elle marche **sur Android**, vérifiée
   depuis l'APK. Il n'y a plus de version web ni de version Windows : la mutuelle est
   une application mobile.
