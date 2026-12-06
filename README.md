# Mutuelle ENSPY — application mobile (v2)

Application Expo / React Native de la mutuelle, branchée sur le back-end
[`mutuelle-back-v2`](https://github.com/steve20400/mutuelle-back-v2) (Spring Boot,
routes en français sous `/api`). La version 2.0.0 est une refonte : l'ancienne
application (v1.0.0) appelait un autre back-end, au modèle différent (sessions,
bilans), dont il ne restait aucune route compatible.

## Deux connexions, cinq rôles

| Connexion | Rôle | Onglets |
|---|---|---|
| Membre (courriel) | Membre | Accueil · Versements · Emprunts · Aides et retraits |
| Bureau (identifiant du poste) | Secrétaire général | Accueil · Membres · Sorties · Emprunts · Gestion |
| | Trésorier | Accueil · Membres · Versements · Sorties · Emprunts |
| | Président, commissaire aux comptes | Accueil · Membres · Versements · Sorties · Emprunts (consultation) |

Le compte (identité, mot de passe, code PIN, déconnexion) s'ouvre depuis l'avatar en haut à droite.

**Parcours d'un nouveau membre** : le SG l'enregistre (mot de passe provisoire
`MonMot2Passe!`) → première connexion, le membre choisit son mot de passe → il
déclare le paiement de son inscription → le trésorier valide → accès complet.

**Circuit de l'argent** : tout versement (épargne, solidarité, inscription,
remboursement) est déclaré par le membre puis validé par le trésorier. Toute
sortie (aide, retrait, emprunt) est examinée par le SG puis payée par le
trésorier ; pour une aide ou un retrait, le membre confirme ensuite la réception.

## Deux versions à l'issue de la phase 1

- `main` : le design actuel (bleu nuit), application « Mutuelle ENSPY ».
- `phase1/version2` : le design aux couleurs de l'ENSPY (orange) des maquettes, application
  « Mutuelle ENSPY v2 » (identifiant Android `cm.enspy.mutuelle.v2`) : elle s'installe à côté de la
  première. Même back-end, même base de données ; seule l'interface change.

## Organisation du code

```
app/                      écrans (expo-router)
  (auth)/                 connexion membre/bureau, code PIN
  (membre)/               activation, inscription, puis onglets du membre
  (bureau)/               onglets du bureau filtrés par rôle, fiche membre, nouveau membre
  compte.tsx              compte, commun aux deux connexions
src/api/                  client HTTP (jeton, renouvellement, erreurs), routes, types
src/hooks/useDonnees.ts   lectures et actions (TanStack Query)
src/store/authStore.ts    session : type de compte, membre, poste, verrouillage
src/components/kit.tsx    briques d'écran (en-tête, tuiles, listes, encarts, segments)
src/utils/libelles.ts     libellés et couleurs des statuts
```

## Configuration

L'adresse du back-end est lue **à la compilation** dans `EXPO_PUBLIC_API_URL`
(par défaut `https://mutuelle-back-v2.onrender.com`). Les jetons JWT renvoyés à la
connexion sont envoyés à chaque requête et renouvelés par `POST /api/auth/refresh`,
ce qui permet d'activer `SECURITE_JWT_OBLIGATOIRE` côté back-end sans modifier l'application.

## Intégration continue

- `verifier.yml` : à chaque poussée, types TypeScript, ESLint et assemblage du
  bundle JavaScript Android.
- `build-apk.yml` : APK Android en artefact, sur `main`, les branches `refonte/*`
  et chaque étiquette `v*`.

- `build-windows.yml` : version Windows (installateur et version portable `.exe`), sur `main`
  et chaque étiquette `v*`. C'est l'export web de l'application dans une fenêtre Electron
  (`desktop/main.js`) : le même code, sans application à part. Les exécutables ne sont pas
  signés : au premier lancement, Windows SmartScreen affiche « Windows a protégé votre
  ordinateur » ; cliquer sur « Informations complémentaires », puis « Exécuter quand même ».

Rien n'est compilé en local : il suffit de pousser, puis de récupérer l'APK dans
l'onglet Actions.

## Versions

Numérotation `MAJEUR.MINEUR.CORRECTIF`. Une branche courte par évolution,
fusionnée dans `main` avec `--no-ff`, puis étiquetée.

- `v1.0.0` : application du cours, branchée sur l'ancien back-end.
- `v2.0.0` : refonte sur `mutuelle-back-v2`.
