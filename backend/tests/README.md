# Documentation des tests backend — JMDB

## 1. Objectif

Le projet JMDB dispose d'une suite de tests automatisés pour vérifier le comportement de son backend.

L'objectif est de détecter les régressions, de sécuriser les fonctionnalités essentielles et de vérifier que les règles métier sont respectées.

Les tests portent principalement sur :

- l'authentification et les autorisations ;
- la création et la gestion des utilisateurs ;
- la gestion des favoris ;
- la protection des routes de l'API ;
- le filtrage des films réservés aux adultes ;
- les fonctions utilitaires ;
- le filtrage des films selon leurs genres ;
- la gestion des erreurs et la limitation des requêtes ;
- la route de santé de l'API.

Les tests sont conçus pour être exécutés sans connexion à une véritable base de données MySQL.

## 2. Technologies utilisées

| Outil        | Rôle                                                          |
| ------------ | ------------------------------------------------------------- |
| Jest         | Exécution des tests, assertions et simulation des dépendances |
| Supertest    | Envoi de requêtes HTTP aux applications Express de test       |
| Express      | Création des applications utilisées pendant les tests         |
| jsonwebtoken | Création et vérification des tokens JWT dans les tests        |

Jest permet notamment de vérifier qu'une fonction renvoie le résultat attendu.

Supertest permet de simuler des requêtes HTTP sans démarrer le serveur backend.

## 3. Organisation des fichiers

Les tests sont regroupés dans `backend/tests/`.

```text
backend/
└── tests/
    ├── adminMiddleware.test.js
    ├── app.integration.test.js
    ├── authController.test.js
    ├── authMiddleware.test.js
    ├── favoriteControllers.test.js
    ├── health.test.js
    ├── studio.test.js
    ├── tags.test.js
    ├── userController.test.js
    └── helpers/
        ├── mockDb.js
        └── tokens.js
```

### Les fichiers de tests

| Fichier                       | Fonctionnalité testée                                                |
| ----------------------------- | -------------------------------------------------------------------- |
| `adminMiddleware.test.js`     | Vérification des droits administrateur                               |
| `app.integration.test.js`     | Vérification des routes de la véritable application Express          |
| `authController.test.js`      | Connexion, création d'utilisateur et changement de mot de passe      |
| `authMiddleware.test.js`      | Vérification des tokens JWT                                          |
| `favoriteControllers.test.js` | Gestion et sécurité des favoris                                      |
| `health.test.js`              | Disponibilité de la route de santé                                   |
| `studio.test.js`              | Nettoyage des noms de studios                                        |
| `tags.test.js`                | Nettoyage et normalisation des tags                                  |
| `userController.test.js`      | Récupération de la liste des utilisateurs                            |

### Les fichiers helpers

`mockDb.js` fournit un faux client de base de données pour les tests qui en ont besoin.

`tokens.js` centralise la création de plusieurs types de tokens JWT :

- utilisateur standard ;
- administrateur ;
- token expiré ;
- token signé avec une mauvaise clé.

Ces helpers évitent de répéter du code dans les différents tests.

## 4. Détail des tests

### 4.1. Authentification — `authMiddleware.test.js`

Cette suite vérifie le middleware chargé de contrôler les tokens JWT.

Les scénarios testés sont :

- absence de token : réponse HTTP 401 ;
- token expiré : réponse HTTP 401 ;
- token invalide : réponse HTTP 403 ;
- token valide : accès autorisé avec les informations de l'utilisateur.

Elle vérifie que les routes protégées ne sont pas accessibles sans authentification valide.

### 4.2. Autorisations administrateur — `adminMiddleware.test.js`

Cette suite vérifie que les opérations réservées aux administrateurs sont correctement protégées.

Les scénarios testés sont :

- utilisateur non défini : réponse HTTP 403 ;
- utilisateur connecté mais non administrateur : réponse HTTP 403 ;
- administrateur : accès autorisé.

Le middleware est testé dans une application Express isolée, avec un utilisateur simulé.

### 4.3. Contrôleur d'authentification — `authController.test.js`

Cette suite vérifie trois fonctionnalités.

**Connexion (`login`)**

- identifiants manquants ;
- utilisateur inexistant ;
- mot de passe incorrect ;
- connexion réussie ;
- suppression des espaces autour du nom d'utilisateur.

Le test de connexion réussie vérifie également :

- la présence du token JWT ;
- les informations contenues dans le token ;
- sa durée de validité de huit heures ;
- l'absence de `password_hash` dans la réponse.

**Création d'utilisateur (`register`)**

- refus pour un utilisateur non administrateur ;
- refus d'un mot de passe de moins de 12 caractères ;
- refus d'un nom vide ;
- refus des valeurs `isAdmin` non booléennes : nombres, chaînes de caractères et `null` ;
- refus lorsque la propriété `isAdmin` est absente ;
- création réussie d'un utilisateur standard avec `isAdmin: false` ;
- création réussie d'un administrateur avec `isAdmin: true`.

**Changement de mot de passe (`changePassword`)**

- refus pour un utilisateur non administrateur ;
- refus d'un mot de passe trop court ;
- modification réussie.

Les fonctions de modèle utilisateur et les fonctions de bcrypt sont simulées pour éviter toute dépendance à la base de données.

### 4.4. Gestion des utilisateurs — `userController.test.js`

Cette suite vérifie le contrôleur chargé de récupérer les utilisateurs triés par identifiant décroissant.

Les scénarios testés sont :

- récupération de la liste des utilisateurs ;
- absence de `password_hash` dans la réponse HTTP.

Le modèle utilisateur est simulé : aucune requête SQL réelle n'est exécutée.

### 4.5. Gestion des favoris — `favoriteControllers.test.js`

Cette suite vérifie quatre opérations :

| Fonction                | Comportement vérifié                      |
| ----------------------- | ----------------------------------------- |
| `addFavorite`           | Ajout d'un favori                         |
| `unFavorite`            | Suppression d'un favori                   |
| `getAllFavoritesByUser` | Récupération des favoris de l'utilisateur |
| `isFavorite`            | Vérification de la présence d'un film     |

Un point important est vérifié dans ces tests : l'identifiant utilisateur utilisé par le contrôleur provient de `req.user.id`.

Le client transmet uniquement l'identifiant du film (`movieId`). Il ne choisit pas l'identifiant du compte auquel le favori est associé.

Un test de sécurité vérifie explicitement ce comportement en envoyant un `userId` falsifié dans le corps de la requête. Le contrôleur doit ignorer cette valeur et utiliser l'identifiant issu du token JWT.

Le modèle des favoris est simulé pour éviter toute connexion MySQL.

### 4.6. Route de santé — `health.test.js`

Cette suite vérifie la route `GET /health`.

Elle contrôle :

- le code HTTP 200 ;
- la présence du statut `ok` ;
- la présence d'un horodatage ;
- la validité du format ISO 8601 de cet horodatage.

Le routeur est testé isolément.

### 4.7. Fonctions utilitaires — `tags.test.js`

Cette suite vérifie la fonction `cleanTags`.

Les scénarios testés comprennent :

- conversion en minuscules ;
- séparation des tags séparés par des virgules ;
- suppression des espaces inutiles ;
- suppression des doublons ;
- suppression des tags vides ou d'un seul caractère ;
- prise en charge des objets provenant de TMDB ;
- prise en charge d'un mélange de chaînes et d'objets.

### 4.8. Fonctions utilitaires — `studio.test.js`

Cette suite vérifie la fonction `cleanStudioName`.

Elle contrôle :

- la conservation d'un nom valide ;
- le remplacement des slashs par des tirets ;
- la suppression des espaces au début et à la fin ;
- la réduction des espaces multiples ;
- le traitement des valeurs invalides.

### 4.9. Tests d'intégration — `app.integration.test.js`

Contrairement aux tests précédents qui utilisent principalement des applications Express isolées, cette suite charge la véritable application Express depuis `backend/src/app.js`.

Elle permet de vérifier le fonctionnement de plusieurs routes avec leurs véritables routeurs, middlewares et contrôleurs.

Le client MySQL est remplacé par un mock afin de conserver des tests indépendants de la base de données.

**Routes administrateur**

Les tests vérifient que les routes suivantes refusent les requêtes sans token (401) et celles d'un utilisateur non administrateur (403) :

- `GET /api/user/sorted_id`
- `POST /api/purge`
- `GET /api/tmdb/search`
- `GET /api/admin/stats`
- `POST /api/auth/user`
- `DELETE /api/director/1`
- `PUT /api/movie/1`

**Routes accessibles à un utilisateur authentifié**

Les tests vérifient que les routes suivantes refusent les requêtes sans token (401), mais restent accessibles à un utilisateur non administrateur (200) :

- `GET /api/movies`
- `GET /api/favorites`

Ce dernier contrôle constitue notamment un test de non-régression : il permet de détecter un éventuel placement incorrect d'un middleware administrateur qui bloquerait l'accès aux favoris.

**Protection des données utilisateur**

Un test vérifie que la requête SQL utilisée pour récupérer les utilisateurs ne sélectionne pas `password_hash` et n'utilise pas `SELECT *`.

**Filtrage des films Xadulte**

Deux tests vérifient la règle métier qui exclut les films dont le seul genre est `Xadulte` pour les utilisateurs non administrateurs :

- `GET /api/movies` : vérification du filtre SQL appliqué à la liste des films ;
- `GET /api/movies/:id` : vérification du filtre SQL appliqué à la consultation individuelle d'un film.

Le filtrage repose sur le nom du genre (`Xadulte`) et non sur son identifiant numérique. Cela évite de rendre la règle métier dépendante d'un ID susceptible de changer dans la base de données.

Les films associés à plusieurs genres, dont `Xadulte`, ne sont pas exclus par cette règle : elle concerne uniquement les films dont `Xadulte` est le seul genre.

Ces tests inspectent la structure et les conditions des requêtes SQL, mais ne les exécutent pas contre une véritable base MySQL.

**Gestion des erreurs**

Un test simule une erreur de base de données sur `GET /api/user/sorted_id`.

Il vérifie que l'application renvoie une réponse HTTP 500 générique et ne divulgue pas le détail de l'erreur SQL au client.

**Limitation des tentatives de connexion**

Un test vérifie que le limiteur de connexion bloque la sixième tentative dans la fenêtre de limitation, après cinq tentatives autorisées.

La réponse attendue est HTTP 429.

Cette suite contient 21 tests.

## 5. Exécution des tests

Depuis la racine du projet :

```bash
npm test
```

Jest détecte automatiquement les fichiers correspondant à la convention `*.test.js`, puis exécute les tests.

Pour exécuter les tests de manière séquentielle :

```bash
npm test -- --runInBand
```

Pour relancer un test particulier :

```bash
npx jest backend/tests/favoriteControllers.test.js
```

Pour exécuter uniquement les tests d'intégration :

```bash
npm test -- --runInBand backend/tests/app.integration.test.js
```

## 6. Résultat actuel

Au 4 décembre 2026, la suite contient :

| Indicateur        | Résultat |
| ----------------- | -------: |
| Suites de tests   |        9 |
| Tests automatisés |       66 |
| Suites réussies   |        9 |
| Tests réussis     |       66 |
| Tests échoués     |        0 |

**Dernier résultat obtenu :**

```text
Test Suites: 9 passed, 9 total
Tests:       66 passed, 66 total
Snapshots:   0 total
```

Les vérifications complémentaires passent également :

- `npm run lint` : réussi ;
- `npm run format:check` : réussi.

Ces résultats correspondent aux dernières exécutions locales. Ils ne constituent pas une confirmation du résultat de la CI GitHub.

## 7. Choix techniques et isolation des tests

La majorité des tests de contrôleurs utilisent des fonctions simulées (_mocks_).

Par exemple, lorsqu'un contrôleur appelle `favoriteModel.insertFavorite()`, le test remplace cette fonction par une fonction Jest.

Cela permet de vérifier :

- que la bonne fonction est appelée ;
- que les bons paramètres lui sont transmis ;
- que le contrôleur renvoie la bonne réponse HTTP.

Aucune base de données réelle n'est nécessaire pour ces scénarios.

Les tests unitaires et les tests de contrôleurs utilisent des applications Express isolées lorsqu'ils ont besoin de simuler des requêtes HTTP.

La suite d'intégration adopte une approche différente : elle charge la véritable application Express et ses routeurs, tout en simulant uniquement le client MySQL.

Certains tests d'intégration inspectent ainsi la requête SQL générée pour vérifier que les règles métier sont bien appliquées. Ils ne valident toutefois pas l'exécution de cette requête contre un véritable serveur MySQL.

Dans les deux cas, Supertest permet d'effectuer des requêtes HTTP sans démarrer le serveur de production.

Cette approche permet d'exécuter les tests rapidement et indépendamment de l'environnement MySQL.

## 8. Limites actuelles

Cette suite couvre plusieurs fonctionnalités essentielles du backend, mais elle ne couvre pas encore l'ensemble de l'application.

En particulier :

- les requêtes SQL ne sont pas exécutées contre une véritable base MySQL ;
- les fonctions de tri des favoris ne sont pas encore testées ;
- seules certaines routes sont actuellement vérifiées à travers la véritable application Express ;
- les tests du modèle et de ses requêtes SQL restent à développer ;
- les appels externes à TMDB et Cloudinary ne sont pas testés ;
- les tests de bout en bout ne sont pas encore mis en place.

Il faut donc distinguer les tests unitaires, les tests de contrôleurs et les tests d'intégration actuellement disponibles des futurs tests d'intégration avec une véritable base de données et des tests de bout en bout.

## 9. Évolutions possibles

La suite pourra être enrichie progressivement avec :

- des tests des modèles et des requêtes SQL ;
- des tests d'intégration avec une base de données dédiée ;
- une couverture plus complète des routes et de leurs middlewares ;
- des tests des fonctionnalités d'import et d'export ;
- des tests des appels externes à TMDB et Cloudinary ;
- une couverture plus complète des erreurs et des cas limites.

L'objectif est de privilégier des tests utiles, lisibles et faciles à maintenir plutôt que de rechercher un nombre élevé de tests sans valeur fonctionnelle.

---

**État actuel :** une suite de 66 tests automatisés est opérationnelle. Elle couvre les principales règles d'authentification, d'autorisation, de gestion des utilisateurs et des favoris, le filtrage des films exclusivement classés `Xadulte`, plusieurs fonctions utilitaires ainsi qu'un ensemble de routes de la véritable application Express.
