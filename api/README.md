# API Pollution

API REST en Node.js / Express / TypeScript, branchée sur une base PostgreSQL avec l'ORM Sequelize.

```
src/
├── index.ts                       démarrage du serveur, CORS, création de la table et données initiales
├── config.ts                      paramètres de connexion à la base (variables d'environnement)
├── seed.ts                        pollutions insérées au premier démarrage
├── utils/
│   └── password.ts                hachage et vérification des mots de passe
├── models/
│   ├── index.ts                   connexion Sequelize à PostgreSQL
│   ├── pollutions.model.ts        table « pollution »
│   └── users.model.ts             table « users »
├── controllers/
│   ├── pollution.controllers.ts   logique de chaque route (findAll, findByPk, create, update, destroy)
│   └── user.controllers.ts        idem pour les utilisateurs, plus la connexion
└── routes/
    ├── index.ts                   enregistre toutes les routes
    ├── pollution.routes.ts        URL → contrôleur
    └── user.routes.ts
```

## Routes

| Méthode | Route                 | Rôle                          | Réponse            |
|---------|-----------------------|-------------------------------|--------------------|
🔒 = jeton obligatoire (`Authorization: Bearer <jeton>`), sinon **401** (voir « Jeton JWT » plus bas).

| Méthode | Route                 | Rôle                          | Jeton | Réponse            |
|---------|-----------------------|-------------------------------|-------|--------------------|
| GET     | `/health`             | Vérifie que le serveur répond |       | 200                |
| GET     | `/api/pollutions`     | Liste des pollutions          | 🔒    | 200, 401           |
| GET     | `/api/pollutions/:id` | Détail d'une pollution        | 🔒    | 200, 401, 404      |
| POST    | `/api/pollutions`     | Création                      | 🔒    | 201, 400, 401      |
| PUT     | `/api/pollutions/:id` | Modification                  | 🔒    | 200, 400, 401, 404 |
| PATCH   | `/api/pollutions/:id/statut` | Changement de statut (signalee, en-cours, nettoyee) | 🔒 | 200, 400, 401, 404 |
| DELETE  | `/api/pollutions/:id` | Suppression                   | 🔒    | 204, 401, 404      |
| GET     | `/api/users`          | Liste des utilisateurs        | 🔒    | 200, 401           |
| GET     | `/api/users/:id`      | Détail d'un utilisateur       | 🔒    | 200, 401, 404      |
| POST    | `/api/users`          | Création d'un utilisateur (inscription) |  | 201, 400, 409 |
| DELETE  | `/api/users/:id`      | Suppression                   | 🔒    | 204, 401, 404      |
| POST    | `/api/users/login`    | Connexion : renvoie le jeton  |       | 200, 400, 401      |

Les routes `/api/users/…` existent aussi sous `/api/utilisateur/…` (nom utilisé par l'exercice 06),
et `/api/pollutions/…` sous `/api/pollution/…`. Un id non numérique (`/api/pollutions/abc`) renvoie 400.

Les utilisateurs ne sont jamais renvoyés avec leur mot de passe. Celui-ci est enregistré
**haché** (`utils/password.ts`, module `crypto` de Node.js) : même en lisant la table dans
pgAdmin, on ne peut pas le retrouver. Le cours utilise `bcryptjs` ; on garde `scrypt`, intégré à
Node.js, qui joue le même rôle (sel aléatoire + empreinte lente) sans dépendance de plus.

## Jeton JWT (exercice 06)

Un **JWT** (JSON Web Token) est un texte en 3 parties séparées par des points :
`en-tête.contenu.signature`. L'en-tête et le contenu sont du JSON encodé en Base64URL : **tout le
monde peut les lire** (jwt.io), le jeton est signé mais pas chiffré. La signature (HS256) est
calculée avec une clé secrète que seule l'API connaît : si un seul caractère du jeton change, elle
ne correspond plus et l'API refuse le jeton.

| Étape | Fichier | Ce qui se passe |
|---|---|---|
| 1. Connexion | `controllers/user.controllers.ts` (`login`, `generateAccessToken`) | le mot de passe est vérifié, puis `jwt.sign({ id, login, role }, clé, { expiresIn })`. Le jeton part dans l'en-tête `Authorization: Bearer <jeton>`, l'utilisateur (sans mot de passe) dans le corps JSON |
| 2. CORS | `index.ts` | `exposedHeaders: "Authorization"` : sans lui, le navigateur cache cet en-tête au Front. `allowedHeaders` autorise le Front à l'envoyer |
| 3. Contrôle | `routes/jwtMiddleware.ts` (`checkJwt`) | en-tête présent, schéma `Bearer`, signature HS256 et date d'expiration (`exp`) vérifiés par `jwt.verify()`. Sinon 401. Si tout va bien, le contenu du jeton est rangé dans `req.token` |
| 4. Protection | `routes/pollution.routes.ts`, `routes/user.routes.ts` | `app.use("/api/pollutions", checkJwt, router)` protège toutes les routes du routeur d'un coup ; pour les utilisateurs, `checkJwt` est placé route par route (connexion et inscription restent publiques) |

Le contenu du jeton : `id`, `login`, `role`, plus `iat` (date de création) et `exp` (expiration)
ajoutés par `jsonwebtoken`. **Jamais de mot de passe.**

### Variables d'environnement du jeton

| Variable | Rôle | Valeur |
|---|---|---|
| `ACCESS_TOKEN_SECRET` | clé qui signe les jetons | sur Render : générée au hasard par le Blueprint (`generateValue: true` dans `render.yaml`). En local : clé de développement si elle manque. **En production, l'API refuse de démarrer sans elle** |
| `ACCESS_TOKEN_EXPIRES_IN` | durée de vie du jeton | `1800s` (30 minutes) par défaut |

Si le Blueprint ne crée pas `ACCESS_TOKEN_SECRET`, l'ajouter à la main : service `pollution-api` →
**Environment** → `ACCESS_TOKEN_SECRET` avec une longue valeur au hasard (**Generate**).

### Scénarios de test (Postman)

1. **200** : `POST /api/utilisateur/login` avec `{ "login": "…", "password": "…" }` → onglet
   **Headers** de la réponse : `Authorization: Bearer eyJ…`. Le JSON ne contient pas le mot de passe.
2. **200** : `GET /api/pollutions`, onglet **Authorization** → type **Bearer Token**, coller le jeton
   (sans le mot « Bearer »).
3. **401** : `GET /api/pollutions` sans en-tête → `Jeton manquant : connectez-vous.`
4. **401** : en-tête `Authorization: <jeton>` sans `Bearer `, ou jeton modifié d'un caractère → refusé.
5. **401** : lancer l'API en local avec une durée de 5 secondes, se connecter, attendre 6 s, puis
   appeler `GET /api/pollutions` → `Jeton expiré : reconnectez-vous.`

   ```bash
   ACCESS_TOKEN_EXPIRES_IN=5s npm run dev
   ```

## Table `pollution`

| Colonne           | Type      | Obligatoire |
|-------------------|-----------|-------------|
| `id`              | integer   | clé primaire, auto-incrémentée |
| `titre`           | varchar(100) | oui |
| `type`            | varchar   | oui (Plastique, Chimique, Dépôt sauvage, Eau, Air, Autre) |
| `description`     | text      | oui |
| `dateObservation` | date      | oui |
| `lieu`            | varchar   | oui |
| `latitude`        | float     | oui (-90 à 90) |
| `longitude`       | float     | oui (-180 à 180) |
| `photoUrl`        | text      | non : adresse http(s) d'une image, **ou la photo elle-même en base64** (`data:image/jpeg;base64,…`) |
| `indice`          | integer   | non (entier >= 0, vide = non évalué) |
| `auteurId`        | integer   | non : clé étrangère vers `users.id`, vide = auteur inconnu |
| `statut`          | varchar(20) | oui : `signalee` (par défaut), `en-cours` ou `nettoyee` |
| `dateNettoyage`   | date      | non : remplie au passage en `nettoyee`, vidée si l'on revient en arrière |

Les photos envoyées depuis l'appareil sont donc **stockées dans la base** (colonne `text`), pas
dans des fichiers sur le serveur. Le Front les réduit et les compresse avant l'envoi ; l'API
accepte des requêtes jusqu'à **2 Mo** (`express.json({ limit: "2mb" })`, 413 au-delà) et refuse
une photo qui n'est ni une adresse http(s) ni une image base64. La base gratuite de Render est
limitée à 1 Go : avec des photos d'environ 250 Ko, cela laisse la place pour plusieurs milliers.

La colonne `indice` (exercice 04) a été ajoutée **à la main** dans pgAdmin, car
`sequelize.sync()` crée les tables manquantes mais ne modifie jamais une table existante :

```sql
ALTER TABLE pollution ADD COLUMN indice integer;
```

Sur une base neuve, `sync()` crée directement la table avec cette colonne.

La colonne `auteurId` (lot B) a été ajoutée de la même façon. C'est une **clé étrangère** : la
base refuse un auteur qui n'existe pas, et si un compte est supprimé, ses pollutions restent
mais deviennent « Auteur inconnu » (`ON DELETE SET NULL`). Les guillemets gardent la majuscule :

```sql
ALTER TABLE pollution ADD COLUMN "auteurId" integer REFERENCES users(id) ON DELETE SET NULL;
```

Les colonnes `statut` et `"dateNettoyage"` (lot F) ont aussi été ajoutées dans pgAdmin :

```sql
ALTER TABLE pollution ADD COLUMN statut varchar(20) NOT NULL DEFAULT 'signalee';
ALTER TABLE pollution ADD COLUMN "dateNettoyage" date;
```

Le statut ne change **que** par `PATCH /api/pollutions/:id/statut` avec `{ "statut": "nettoyee" }`
(400 si la valeur est inconnue) : la modification classique (`PUT`) ne le touche pas.

Côté Sequelize, deux **associations** relient les tables (`models/index.ts`) : une pollution
`belongsTo` son auteur, un utilisateur `hasMany` pollutions. L'API renvoie ainsi chaque
pollution avec `auteur: { id, prenom, nom }` (jamais l'email ni le mot de passe). L'auteur est
fixé à la création et ne change pas quand on modifie la pollution.

⚠️ L'API vérifie maintenant que l'on est **connecté** (jeton JWT), mais pas encore **qui** modifie
ou supprime : l'auteur est celui que le Front envoie. Le jeton contient déjà `id` et `role` : une
prochaine étape pourra les lire dans `req.token` et refuser (403) ce qui n'appartient pas à l'utilisateur.

## Table `users`

| Colonne    | Type        | Obligatoire |
|------------|-------------|-------------|
| `id`       | integer     | clé primaire, auto-incrémentée |
| `login`    | varchar(50) | oui, unique |
| `password` | varchar     | oui (haché) |
| `nom`      | varchar     | oui |
| `prenom`   | varchar     | oui |
| `email`    | varchar     | oui, unique, format email |
| `role`     | varchar(20) | oui, `utilisateur` (par défaut) ou `admin` |

La colonne `role` (TP05) a été ajoutée **à la main** dans pgAdmin. On devient admin en
changeant la valeur directement dans la base : l'API ignore un rôle envoyé à l'inscription.

```sql
ALTER TABLE users ADD COLUMN role varchar(20) NOT NULL DEFAULT 'utilisateur';
UPDATE users SET role = 'admin' WHERE login = 'romainziegler';
```

Les tables sont créées automatiquement au démarrage (`sequelize.sync()`), puis remplie avec `seed.ts` si elle est vide.

## Déploiement sur Render

Le fichier `render.yaml`, à la racine du dépôt, est un **Blueprint** : il décrit en une fois
les trois services du projet, et Render les crée tous d'un coup. Le Blueprint ne reprend pas
les services créés à la main : s'ils existent déjà, Render crée des copies avec un suffixe
(`pollution-api-xgk5`…). Il faut donc supprimer les services créés à la main avant.

| Service          | Type             | Rôle                                              |
|------------------|------------------|---------------------------------------------------|
| `pollution-db`   | PostgreSQL       | la base de données (table `pollution`)            |
| `pollution-api`  | Web Service Node | cette API, dossier `api/`                         |
| `projet_ziegler_romain` | Static Site | le site Angular, dossier `Front/`          |

Adresses actuelles : le site <https://projet-ziegler-romain-xgk5.onrender.com> et l'API
<https://pollution-api-xgk5.onrender.com> (Render ajoute le suffixe `-xgk5` aux noms du Blueprint).

### Étapes

1. **Pousser le code sur GitHub.** Render lit le dépôt GitHub, pas l'ordinateur : le dossier
   `api/` et `render.yaml` doivent être poussés sur la branche à déployer.
2. Sur <https://dashboard.render.com> : **New → Blueprint**.
3. Choisir le dépôt `projet_ziegler_romain`, puis la **branche** (`tp04`, ou `main` une fois la PR fusionnée).
4. Render affiche les trois services trouvés dans `render.yaml` : cliquer sur **Apply** (ou **Deploy Blueprint**).
5. Attendre la fin des déploiements (quelques minutes). Render crée d'abord la base, puis :
   - l'API : `npm install --include=dev && npm run build`, puis `npm run start` ;
   - le Front : `npm install && npm run build`.

   Render transmet l'adresse de la base à l'API dans la variable `DATABASE_URL` : aucun mot de
   passe n'est à recopier.
6. Vérifier les journaux de `pollution-api` (onglet **Logs**). On doit y lire `Synced db.`
   (table créée), puis le message d'insertion des données initiales.

### Tester l'API GET pollution

L'adresse de l'API est affichée en haut de la page du service `pollution-api`
(par exemple `https://pollution-api-xgk5.onrender.com`). Ouvrir dans le navigateur :

- `https://<adresse-de-l-api>/health` → `{"status":"OK"}`
- `https://<adresse-de-l-api>/api/pollutions` → `401` depuis l'exercice 06 : il faut un jeton
  (voir les scénarios Postman plus haut)

### Relier le Front à l'API

Le Front appelle l'adresse écrite dans `Front/src/environments/environment.ts` (`apiUrl`),
ici `https://pollution-api-xgk5.onrender.com/api`. Render ajoute un suffixe (`-xgk5`) quand le
nom est déjà pris : si l'adresse de l'API change, la recopier dans `apiUrl` (en gardant `/api`
à la fin), committer et pousser. Render redéploie le Front tout seul.

### Si le Blueprint échoue

- **« free database limit »** : le plan gratuit n'autorise qu'**une** base PostgreSQL gratuite
  par compte. Supprimer l'ancienne base (Dashboard → la base → Settings → Delete) ou
  réutiliser l'existante (voir la méthode manuelle).
- **Dossier introuvable (`rootDir`)** : la branche choisie ne contient pas encore `api/` ou
  la version corrigée de `render.yaml` : pousser, puis relancer (**Manual Sync**).
- **Render propose des noms avec un suffixe** (`-xgk5`) : des services du même nom existent
  déjà. Ne pas valider, supprimer les services créés à la main, puis relancer (**Manual Sync**).

### Méthode manuelle (sans Blueprint)

1. **New → PostgreSQL** : nom `pollution-db`, plan Free → Create. Copier son **Internal Database URL**.
2. **New → Web Service** : le dépôt et la branche, puis
   - Root Directory : `api`
   - Build Command : `npm install --include=dev && npm run build`
   - Start Command : `npm run start`
   - Health Check Path : `/health`
   - Variable d'environnement : `DATABASE_URL` = l'Internal Database URL copiée
3. Tester comme ci-dessus, puis relier le Front.

### À savoir (plan gratuit)

- L'API **s'endort** après 15 minutes sans visite : la première requête peut prendre
  près d'une minute, le temps qu'elle redémarre. L'ouvrir avant une présentation.
- La base gratuite **expire au bout de 30 jours** : il faut alors en recréer une.

## Lancer l'API sur son ordinateur

Il n'y a pas de PostgreSQL sur l'ordinateur : l'API locale se connecte à la base **Render**.

1. Sur Render, ouvrir la base `pollution-db` → **Connect** → copier l'**External Database URL**.
2. Dans `api/`, copier `.env.example` en `.env` et y coller l'adresse après `DATABASE_URL=`.
   `.env` contient le mot de passe : il est ignoré par Git et ne doit jamais être commité.
3. Lancer :

   ```bash
   npm install
   npm run dev
   ```

   On doit lire `Synced db.`. Sans `.env`, l'API démarre mais affiche
   `Failed to sync db: SequelizeConnectionRefusedError ECONNREFUSED` : elle ne trouve pas de base.
4. Tester : <http://localhost:3000/api/pollutions>, puis le Front avec `npm start` dans `Front/`.

## Variables d'environnement

L'API lit la connexion à la base dans `DATABASE_URL`
(`postgres://utilisateur:motdepasse@hote:5432/base`), fournie par Render. À défaut, elle utilise
`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` et `DB_NAME` (valeurs par défaut dans `config.ts`).
Aucun mot de passe n'est écrit dans le code, car le dépôt est public.

## Côté Front

Le Front appelle cette API à l'adresse `apiUrl` de `Front/src/environments/` :
`http://localhost:3000/api` en local (`npm start`), l'adresse Render une fois déployé.

| Service Angular   | Fichier                                         | Routes appelées      |
|-------------------|-------------------------------------------------|----------------------|
| `PollutionService` | `Front/src/app/features/pollutions/services/pollution.service.ts` | `/api/pollutions` |
| `UserService`      | `Front/src/app/core/services/user.service.ts`           | `/api/users`      |

Pour l'indice de dangerosité (exercice 04), le Front traduit le nombre en niveau :

| Indice | Niveau (`PollutionLevelPipe`) | Fond (`HighlightPollutionDirective`) |
|--------|-------------------------------|--------------------------------------|
| vide   | Non évalué | gris |
| 0-20   | Faible     | vert clair |
| 21-50  | Modérée    | jaune |
| 51-100 | Élevée     | orange |
| 101+   | Dangereuse | rouge |

Les seuils sont écrits une seule fois, dans `Front/src/app/shared/utils/pollution-level.ts`.

L'API simulée dans le navigateur des TP02-TP03 a été retirée : toutes les données
viennent maintenant de PostgreSQL.
