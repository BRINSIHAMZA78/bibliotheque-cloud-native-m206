# Étape 3 : authentification JWT

> Statut : **fait, testé.** Le service d'authentification, construit et vérifié avec curl.

## Objectif

Créer **auth-service (port 4002)** : inscription, connexion, et protection des routes avec un token JWT et des rôles (admin, bibliothécaire, adhérent). Et comprendre en détail les deux librairies de l'étape : **jsonwebtoken** (le token) et **bcryptjs** (le mot de passe).

## Ce qu'on construit

### auth-service (port 4002)

Ses données : les comptes (nom, email, mot de passe chiffré, rôle).

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| POST | `/auth/inscription` | Créer un compte |
| POST | `/auth/connexion` | Se connecter, recevoir un token JWT |
| GET | `/auth/verifier` | Vérifier un token (utilisée par la gateway) |
| GET | `/auth/moi` | Voir son propre profil (route protégée) |
| GET | `/auth/comptes` | Lister tous les comptes (route protégée, admin seulement) |

### Les rôles

| Rôle | Peut faire |
| --- | --- |
| admin | Tout : gérer les livres, les adhérents, les comptes |
| bibliothécaire | Gérer les livres et les emprunts |
| adhérent | Voir le catalogue, voir ses propres emprunts |

## JWT, en détail

### Définition : qu'est-ce que JWT, à quoi ça sert ?

**JWT** (JSON Web Token, « jeton web JSON ») est un **jeton signé** qui prouve « je suis connecté, et voici qui je suis ». Après la connexion, le serveur donne un token au client. Ensuite, à chaque appel protégé, le client renvoie le token dans le header `Authorization: Bearer <token>`. Le serveur vérifie la **signature** du token : si elle est bonne, il laisse passer ; sinon, il refuse avec `401`.

À quoi ça sert, concrètement :

- **Prouver l'identité sans redemander le mot de passe** : le client se connecte une fois, puis il montre son token.
- **Porter des informations** : le token contient l'id, l'email et le rôle de l'utilisateur — le serveur les lit directement dans le token.
- **Ne rien stocker côté serveur** : le serveur ne garde pas de session. Il vérifie juste la signature à chaque fois. C'est pour ça que JWT marche bien avec les microservices : n'importe quel service peut vérifier un token, sans appeler une base de sessions.

Le token n'est pas un mot de passe : il **expire** (chez nous après 1 heure), et il ne contient **jamais** le mot de passe.

### Structure : header.payload.signature

Un token JWT, c'est **3 parties séparées par des points** : `header.payload.signature`. Chaque partie est encodée en base64 (un alphabet de lettres, chiffres, `-` et `_`, lisible partout).

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJhZG1pbkBiaWJsaW90aGVxdWUubWEiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY0NjA3MDMsImV4cCI6MTc5NjQ2NDMwM30.atRyMTKREC1cXOWplcWPmbSYUNRCLt80-Fh7JEJgi88
└────────────── HEADER ──────────────┘ └────────────────────────────────────── PAYLOAD ──────────────────────────────────────┘ └──────────── SIGNATURE ─────────────┘
```

Exemple réel (token généré pour le compte admin du projet, avec le SECRET de développement) :

**1. Header (l'en-tête)** — l'algorithme utilisé :

```json
{ "alg": "HS256", "typ": "JWT" }
```

`HS256` veut dire : signature HMAC avec SHA-256. `typ` veut dire : c'est un JWT.

**2. Payload (le contenu)** — les informations portées par le token :

```json
{
  "id": 1,
  "email": "admin@bibliotheque.ma",
  "role": "admin",
  "iat": 1796460703,
  "exp": 1796464303
}
```

- `id`, `email`, `role` : ce qu'on a mis dans le token à la connexion (avec `jwt.sign`).
- `iat` (*issued at*) : la date de création du token (en secondes depuis 1970).
- `exp` (*expires*) : la date d'expiration — ici 1 heure après `iat` (`expiresIn: '1h'`). Après cette date, le token est refusé.

**3. Signature** — la preuve que le token n'a pas été modifié :

```text
signature = HMAC-SHA256( base64(header) + "." + base64(payload), SECRET )
```

La signature est calculée avec le **SECRET**, une clé connue seulement du serveur. Si quelqu'un change le payload (par exemple, il s'attribue le rôle `admin`), la signature ne correspond plus — `jwt.verify` refuse le token. C'est pour ça qu'on ne peut pas falsifier un token sans connaître le SECRET.

> Pour décoder un token (voir son contenu), coller le token sur [jwt.io](https://jwt.io) : le header et le payload s'affichent en clair. Attention : le contenu du token est **lisible par tout le monde** (il est seulement encodé, pas chiffré) — on n'y met jamais de secret, jamais de mot de passe.

### Le flux complet : de l'inscription à la vérification par la gateway

```mermaid
flowchart TD
    A["Client : inscription<br/>POST /auth/inscription<br/>nom, email, motDePasse"] --> B["auth-service : bcrypt.hash<br/>mot de passe chiffré, stocké"]
    B --> C["Client : connexion<br/>POST /auth/connexion<br/>email, motDePasse"]
    C --> D["auth-service : bcrypt.compare<br/>mot de passe correct ?"]
    D -->|Non| E["401 : Email ou mot de passe incorrect"]
    D -->|Oui| F["auth-service : jwt.sign<br/>token = header.payload.signature"]
    F --> G["Client : garde le token"]
    G --> H["Client : appel protégé<br/>GET /emprunts<br/>Authorization: Bearer TOKEN"]
    H --> I["Gateway : vérifie le token<br/>GET /auth/verifier"]
    I --> J["auth-service : jwt.verify<br/>signature valide ?"]
    J -->|Non| K["401 : Token invalide"]
    J -->|Oui| L["Gateway : fait suivre<br/>vers emprunts-service"]
    L --> M["Réponse 200 au client"]
```

Les 5 étapes du flux :

1. **Inscription** : le client envoie nom, email, mot de passe. Le serveur chiffre le mot de passe (bcrypt) et crée le compte. Il ne renvoie jamais le mot de passe.
2. **Connexion** : le client envoie email et mot de passe. Le serveur compare le mot de passe envoyé avec le mot de passe chiffré (bcrypt.compare). Si c'est bon, il crée le token (`jwt.sign`) et le renvoie.
3. **Le client garde le token** : il le renverra dans le header `Authorization: Bearer <token>` à chaque appel protégé.
4. **Vérification par la gateway** : avant de faire suivre un appel protégé, la gateway appelle `GET /auth/verifier` avec le token. Auth-service vérifie la signature (`jwt.verify`) et répond 200 (valide) ou 401 (invalide).
5. **Accès** : si le token est valide, la gateway fait suivre l'appel au service. Sinon, elle refuse avec 401.

### Comment importer jsonwebtoken

Commande (à faire chez soi, avec connexion) :

```bash
npm install express@4.21.2 jsonwebtoken@9.0.2 bcryptjs@2.4.3
```

La ligne `require` exacte, dans `routes/auth.js` :

```js
const jwt = require('jsonwebtoken');
```

Les deux fonctions utilisées dans le projet :

```js
// Créer un token : jwt.sign(contenu, SECRET, options).
const token = jwt.sign(
  { id: compte.id, email: compte.email, role: compte.role },
  SECRET,
  { expiresIn: '1h' } // Le token expire après 1 heure.
);

// Vérifier un token : jwt.verify(token, SECRET).
// Si la signature est bonne et le token n'a pas expiré, verify renvoie le contenu décodé.
// Sinon, verify lance une erreur (on la capture avec try / catch).
const utilisateur = jwt.verify(token, SECRET);
```

## Bcrypt, en détail

### Définition : qu'est-ce que bcrypt, à quoi ça sert ?

**Bcrypt** est une fonction de **hachage** pour les mots de passe. Elle transforme un mot de passe en clair en une chaîne illisible, le **hash**, qu'on stocke à la place du mot de passe. À la connexion, on re-hache le mot de passe envoyé et on **compare** les deux hash : s'ils sont égaux, le mot de passe est bon.

À quoi ça sert, concrètement :

- **Ne jamais stocker un mot de passe en clair** : si la base de données est volée, l'attaquant ne trouve que des hash, pas les mots de passe.
- **Ralentir les attaques** : bcrypt est volontairement lent (le « coût », 10 chez nous) — essayer des millions de mots de passe prend trop de temps.
- **Le sel** : bcrypt ajoute un **sel** aléatoire à chaque mot de passe. Deux utilisateurs avec le même mot de passe ont deux hash différents. Sans sel, un attaquant pourrait pré-calculer les hash des mots de passe courants.

### Anatomie d'un hash bcrypt

Exemple réel (le mot de passe `admin123`, haché avec bcryptjs) :

```text
$2a$10$aQPJePjoqrUpUBZTGs1jGu7xUFSMhEvgUrEb5FoYTro95duNLakOi
└┬┘└┬┘└────────── SEL (22 caractères) ──────────┘└─────── HASH (31 caractères) ───────┘
 │  │
 │  └─ 10 : le coût (2^10 = 1024 tours de hachage)
 └─ $2a$ : la version de bcrypt
```

Le hash fait **60 caractères** au total : `$2a$` + coût + sel (22 caractères) + hash (31 caractères). Le sel est stocké **dans** le hash : à la connexion, `bcrypt.compare` relit le sel dans le hash stocké, re-hache le mot de passe envoyé avec ce même sel, et compare les résultats.

### Le flux : hash à l'inscription, compare à la connexion

```mermaid
flowchart TD
    A["Inscription<br/>mot de passe en clair : admin123"] --> B["bcrypt.hash<br/>sel aléatoire + 10 tours<br/>hash de 60 caractères"]
    B --> C["Stockage : seul le hash<br/>est gardé en base"]
    C --> D["Connexion<br/>mot de passe en clair : admin123"]
    D --> E["bcrypt.compare<br/>re-hache avec le même sel<br/>et compare les deux hash"]
    E -->|Égaux| F["Mot de passe correct<br/>token JWT émis"]
    E -->|Différents| G["401 : Email ou mot de passe incorrect"]
```

### Comment importer bcryptjs

La commande est la même que pour jsonwebtoken (les deux librairies s'installent ensemble) :

```bash
npm install express@4.21.2 jsonwebtoken@9.0.2 bcryptjs@2.4.3
```

La ligne `require` exacte, dans `routes/auth.js` :

```js
const bcrypt = require('bcryptjs');
```

Les fonctions utilisées dans le projet :

```js
// À l'inscription : bcrypt.hash(motDePasse, 10).
// 10 = le coût (2^10 tours). Le mot de passe en clair n'est jamais stocké.
const motDePasseChiffre = await bcrypt.hash(motDePasse, 10);

// À la connexion : bcrypt.compare(motDePasseEnvoyé, hashStocké).
// compare renvoie true si c'est le même mot de passe, false sinon.
const ok = await bcrypt.compare(motDePasse, compte.motDePasse);
```

On utilise `bcryptjs` (et pas `bcrypt`) parce qu'il est écrit en JavaScript pur : il s'installe partout sans compilation, y compris sous Windows. Vérifié dans le projet : `bcrypt.compareSync('admin123', hash)` renvoie `true`, `bcrypt.compareSync('faux', hash)` renvoie `false`.

## Chiffrement vs hachage : la différence

C'est la confusion la plus fréquente du cours. Les deux transforment des données en quelque chose d'illisible, mais **ils ne servent pas à la même chose**.

### Définitions

- **Chiffrement (cryptage)** : on transforme un texte en clair en texte chiffré **avec une clé**, et on peut **revenir en arrière** : avec la même clé (ou la clé inverse), on **déchiffre** et on retrouve le texte d'origine. Exemple : chiffrer un message pour l'envoyer, le destinataire le déchiffre avec la clé.
- **Hachage** : on transforme des données en un hash de taille fixe, **sans clé et sans retour possible**. On ne peut **jamais** retrouver le mot de passe à partir du hash. La seule chose qu'on peut faire, c'est **re-hacher** un mot de passe et **comparer** les deux hash.

```mermaid
flowchart TD
    subgraph C ["Chiffrement : réversible"]
        direction LR
        A1["Texte en clair<br/>admin123"] --> B1["Chiffrer<br/>avec une clé"] --> C1["Texte chiffré"] --> D1["Déchiffrer<br/>avec la clé"] --> E1["Texte en clair<br/>admin123"]
    end
    subgraph H ["Hachage : irréversible"]
        direction LR
        A2["Mot de passe<br/>admin123"] --> B2["Hacher<br/>avec un sel"] --> C2["Hash<br/>60 caractères"]
        C2 -.-> D2["On ne retrouve jamais<br/>le mot de passe"]
    end
```

### Tableau de comparaison

|  | Chiffrement (cryptage) | Hachage |
| --- | --- | --- |
| But | Cacher des données pour les retrouver plus tard | Vérifier des données sans les stocker |
| Réversible ? | **Oui** : on déchiffre avec la clé | **Non** : on ne retrouve jamais l'original |
| Clé ? | Oui, une clé (à garder secrète) | Non, mais bcrypt ajoute un **sel** aléatoire |
| On vérifie comment ? | On déchiffre et on compare les textes | On re-hache et on compare les hash |
| Taille du résultat | Variable (proche de l'original) | Fixe (60 caractères pour bcrypt) |
| Même entrée = même sortie ? | Oui (sauf chiffrement avec sel/IV) | Non avec bcrypt : le sel change à chaque fois |
| Exemple du projet | La **signature JWT** (HMAC avec le SECRET) | Le **mot de passe** (bcrypt) |
| Si la base est volée ? | L'attaquant déchiffre tout s'il a la clé | L'attaquant n'a que des hash, inutilisables |

### Bcrypt = hachage avec sel, pas du chiffrement

On dit souvent « chiffrer le mot de passe », mais c'est un abus de langage : **bcrypt ne chiffre pas, il hache**. On ne peut pas « déchiffrer » un hash bcrypt pour retrouver `admin123` — et c'est exactement ce qu'on veut : même si quelqu'un vole la base des comptes, il ne récupère pas les mots de passe. La seule vérification possible, c'est `bcrypt.compare` : re-hacher le mot de passe proposé et comparer.

Et la signature JWT ? C'est un **HMAC** (un hachage avec clé), pas du chiffrement non plus : on ne « déchiffre » pas une signature, on la **recalcule** et on compare. Le token lui-même n'est pas chiffré : son contenu est lisible par tout le monde (base64), seule sa signature prouve qu'il n'a pas été modifié.

## Commandes

À faire chez soi, avec connexion (pas d'internet en salle).

**Étape 1 — Retourne dans le dossier du projet :**

```bash
cd ..
```

- Ce que fait la commande : `cd ..` remonte d'un dossier. Tu étais dans `emprunts-service`, tu reviens dans `bibliotheque`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque`.

**Étape 2 — Crée le dossier du service :**

```bash
mkdir auth-service
```

- Ce que fait la commande : elle crée un dossier qui s'appelle `auth-service`, à côté des autres.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `auth-service` dans la liste.

**Étape 3 — Entre dans ce dossier :**

```bash
cd auth-service
```

- Ce que fait la commande : elle entre dans le dossier `auth-service`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `auth-service`.

**Étape 4 — Crée le fichier package.json :**

```bash
npm init -y
```

- Ce que fait la commande : elle crée `package.json` (la carte d'identité du service).
- Ce que tu dois voir : une ligne `Wrote to .../package.json:` puis le contenu du fichier.

**Étape 5 — Installe les 3 librairies :**

```bash
npm install express@4.21.2 jsonwebtoken@9.0.2 bcryptjs@2.4.3
```

- Ce que fait la commande : elle installe 3 librairies d'un coup : **Express** (le serveur), **jsonwebtoken** (pour créer et vérifier les tokens JWT) et **bcryptjs** (pour chiffrer les mots de passe). On fixe les versions, celles du cours.
- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages` (le nombre exact peut être différent chez toi, c'est normal). Vérifie avec `ls` : `node_modules` et `package-lock.json` doivent apparaître.

**Étape 6 — Crée les dossiers `data` et `routes` :**

```bash
mkdir data routes
```

- Ce que fait la commande : elle crée les deux dossiers d'un coup.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `data` et `routes`.

**Étape 7 — Crée les 3 fichiers :**

Dans VS Code, crée `server.js` (à la racine), `data/comptes.js` (dans `data`) et `routes/auth.js` (dans `routes`). Ou, dans le terminal :

```bash
touch server.js data/comptes.js routes/auth.js
```

Ensuite, copie le code de la section ci-dessous dans chaque fichier.

**Étape 8 — Lance le service pour vérifier :**

```bash
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4002`. Arrête-le avec `Ctrl+C`.

`bcryptjs` chiffre les mots de passe. On l'utilise à la place de `bcrypt`, qui demande une compilation sous Windows.

## Code

Structure du projet :

```text
auth-service/
├── data/
│   └── comptes.js       ← les données (tableau de comptes en mémoire)
├── routes/
│   └── auth.js          ← les routes d'authentification + les middlewares
├── package.json
└── server.js            ← point d'entrée, port 4002
```

`server.js` : même structure que les autres services, avec `PORT = 4002` et le montage sous `/auth`. Le code complet est dans le dossier [`code/auth-service/`](../code/auth-service/).

`data/comptes.js` :

```js
// data/comptes.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les comptes sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// require : on importe bcryptjs, pour chiffrer le mot de passe du compte de départ.
// hashSync : la version synchrone de hash, utilisable directement ici.
const bcrypt = require('bcryptjs');

// Un compte :
// - nom, email : l'identité de l'utilisateur.
// - motDePasse : le mot de passe CHIFFRÉ, jamais en clair.
// - role : 'admin', 'bibliothécaire' ou 'adherent' (par défaut 'adherent').

// db : un seul objet qui contient tout.
// comptes : le tableau des comptes. prochainId : le prochain id à donner.
const db = {
  comptes: [
    // Compte de départ, pour tester tout de suite (à supprimer ou changer en production) :
    // email admin@bibliotheque.ma, mot de passe admin123, rôle admin.
    { id: 1, nom: 'Admin', email: 'admin@bibliotheque.ma', motDePasse: bcrypt.hashSync('admin123', 10), role: 'admin' }
  ],
  prochainId: 2
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/auth.js le récupère avec require('../data/comptes').
module.exports = db;
```

`routes/auth.js` :

```js
// routes/auth.js — les routes de l'API d'authentification.
// Inscription, connexion, vérification du token, profil et liste des comptes.

// require : on importe les librairies.
// express : pour créer le Router.
// jsonwebtoken : pour créer (sign) et vérifier (verify) les tokens JWT.
// bcryptjs : pour chiffrer les mots de passe (hash) et les comparer (compare).
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
// Router : un mini-serveur qui regroupe les routes d'authentification.
// server.js le monte sous /auth.
const router = express.Router();
// On importe les données partagées (le tableau des comptes).
const db = require('../data/comptes');

// SECRET : la clé qui signe les tokens JWT.
// En développement, on met une valeur par défaut.
// En production, elle doit venir d'une variable d'environnement (étape 8) :
// process.env.JWT_SECRET — jamais en dur dans le code.
// Ici, || veut dire : "si la variable n'existe pas, utilise la valeur de secours".
const SECRET = process.env.JWT_SECRET || 'secret-dev-bibliotheque';

// ---------------------------------------------------------------------------
// Middlewares : des fonctions qui s'exécutent avant la route.
// next() veut dire : "c'est bon, passe à la suite (la route)".
// ---------------------------------------------------------------------------

// verifierToken : vérifie le token JWT. 401 si absent ou invalide.
// Le token arrive dans le header Authorization : "Bearer <token>".
function verifierToken(req, res, next) {
  const header = req.headers.authorization;
  // Pas de header, ou pas le mot "Bearer " devant le token : on refuse.
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Token manquant' });
  }
  // split(' ')[1] : on coupe "Bearer <token>" au niveau de l'espace, on garde le token.
  const token = header.split(' ')[1];
  try {
    // jwt.verify : on vérifie la signature du token avec le SECRET.
    // Si elle est bonne, on range l'utilisateur décodé dans req.utilisateur.
    req.utilisateur = jwt.verify(token, SECRET);
    next();
  } catch (err) {
    // Signature fausse, ou token expiré : on refuse.
    return res.status(401).json({ erreur: 'Token invalide' });
  }
}

// verifierRole : vérifie le rôle. 403 si le rôle ne suffit pas.
// ...rolesAutorises : la liste des rôles acceptés, par exemple ('admin', 'bibliothecaire').
// C'est une fonction qui renvoie un middleware : on l'appelle avec les rôles voulus.
function verifierRole(...rolesAutorises) {
  return (req, res, next) => {
    // includes : le rôle de l'utilisateur est-il dans la liste autorisée ?
    if (!rolesAutorises.includes(req.utilisateur.role)) {
      // 403 (Forbidden) : on sait qui tu es, mais tu n'as pas le droit.
      return res.status(403).json({ erreur: 'Accès interdit' });
    }
    next();
  };
}

// ---------------------------------------------------------------------------
// Routes publiques : inscription, connexion, vérification.
// ---------------------------------------------------------------------------

// POST /auth/inscription — créer un compte.
// Le client envoie { nom, email, motDePasse } et, s'il veut, { role }.
router.post('/inscription', async (req, res) => {
  const { nom, email, motDePasse, role } = req.body;
  // find : on cherche un compte avec cet email.
  const existant = db.comptes.find(c => c.email === email);
  if (existant) {
    // 400 (Bad Request) : l'email est déjà utilisé.
    return res.status(400).json({ erreur: 'Email déjà utilisé' });
  }
  // bcrypt.hash : on chiffre le mot de passe (10 = le niveau de chiffrement, le "coût").
  // Le mot de passe en clair n'est jamais stocké.
  const motDePasseChiffre = await bcrypt.hash(motDePasse, 10);
  const compte = {
    id: db.prochainId++,
    nom,
    email,
    motDePasse: motDePasseChiffre,
    // role || 'adherent' : si aucun rôle n'est envoyé, on donne 'adherent' par défaut.
    role: role || 'adherent'
  };
  // push : on ajoute le nouveau compte à la fin du tableau.
  db.comptes.push(compte);
  // 201 (Created). On renvoie le compte SANS le mot de passe, même chiffré.
  res.status(201).json({ id: compte.id, nom: compte.nom, email: compte.email, role: compte.role });
});

// POST /auth/connexion — se connecter, recevoir un token JWT.
// Le client envoie { email, motDePasse }.
router.post('/connexion', async (req, res) => {
  const { email, motDePasse } = req.body;
  // find : on cherche le compte avec cet email.
  const compte = db.comptes.find(c => c.email === email);
  if (!compte) {
    // 401 (Unauthorized) : on ne dit pas si c'est l'email ou le mot de passe qui est faux.
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  // bcrypt.compare : on compare le mot de passe envoyé avec le mot de passe chiffré.
  // compare re-chiffre le mot de passe envoyé (avec le même sel) et compare les deux résultats.
  const ok = await bcrypt.compare(motDePasse, compte.motDePasse);
  if (!ok) {
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  // jwt.sign : on crée le token. Il contient l'id, l'email et le rôle, et expire après 1 heure.
  // La signature est calculée avec le SECRET : personne ne peut modifier le token sans le SECRET.
  const token = jwt.sign(
    { id: compte.id, email: compte.email, role: compte.role },
    SECRET,
    { expiresIn: '1h' }
  );
  // 200 (OK) : on renvoie le token. Le client le gardera pour ses prochains appels.
  res.json({ token });
});

// GET /auth/verifier — vérifier un token.
// C'est la route que la gateway appelle pour protéger les routes.
// Le token arrive dans le header Authorization : "Bearer <token>".
router.get('/verifier', (req, res) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Token manquant' });
  }
  const token = header.split(' ')[1];
  try {
    // jwt.verify : on vérifie la signature et la date d'expiration.
    const utilisateur = jwt.verify(token, SECRET);
    // 200 (OK) : le token est valide. On renvoie l'utilisateur qu'il contient.
    res.json({ valide: true, utilisateur: { id: utilisateur.id, email: utilisateur.email, role: utilisateur.role } });
  } catch (err) {
    return res.status(401).json({ erreur: 'Token invalide' });
  }
});

// ---------------------------------------------------------------------------
// Routes protégées : il faut un token valide (verifierToken).
// ---------------------------------------------------------------------------

// GET /auth/moi — voir son propre profil (route protégée).
// verifierToken s'exécute avant la route : il remplit req.utilisateur, ou refuse avec 401.
router.get('/moi', verifierToken, (req, res) => {
  // find : on cherche le compte avec l'id contenu dans le token.
  const compte = db.comptes.find(c => c.id === req.utilisateur.id);
  if (!compte) {
    return res.status(404).json({ erreur: 'Compte introuvable' });
  }
  // On renvoie le profil SANS le mot de passe, même chiffré.
  res.json({ id: compte.id, nom: compte.nom, email: compte.email, role: compte.role });
});

// GET /auth/comptes — lister tous les comptes (route protégée, admin seulement).
// Les middlewares s'exécutent dans l'ordre, avant la route : d'abord le token, puis le rôle.
router.get('/comptes', verifierToken, verifierRole('admin'), (req, res) => {
  // map : on transforme chaque compte pour enlever le mot de passe chiffré.
  const comptes = db.comptes.map(c => ({ id: c.id, nom: c.nom, email: c.email, role: c.role }));
  res.json(comptes);
});

// module.exports : on partage le router avec server.js.
module.exports = router;
```

## Comment lancer

```bash
cd auth-service && node server.js     # port 4002
```

Attendu : `Serveur démarré : http://localhost:4002`.

## Vérification

```bash
# Inscription
curl -X POST -H "Content-Type: application/json" \
  -d '{"nom":"Sara","email":"sara@example.com","motDePasse":"sara123"}' \
  http://localhost:4002/auth/inscription

# Connexion du compte de départ (admin@bibliotheque.ma / admin123)
curl -X POST -H "Content-Type: application/json" \
  -d '{"email":"admin@bibliotheque.ma","motDePasse":"admin123"}' \
  http://localhost:4002/auth/connexion
```

Attendu : l'inscription renvoie `201` avec le compte **sans** mot de passe. La connexion renvoie `200` avec `{"token":"eyJhbG..."}`. Copier le token pour la suite (dans le terminal, on le met dans une variable : `TOKEN=...`).

```bash
# Vérification du token
curl http://localhost:4002/auth/verifier
curl -H "Authorization: Bearer faux.token.ici" http://localhost:4002/auth/verifier
curl -H "Authorization: Bearer $TOKEN" http://localhost:4002/auth/verifier

# Profil et liste des comptes
curl -H "Authorization: Bearer $TOKEN" http://localhost:4002/auth/moi
curl -H "Authorization: Bearer $TOKEN" http://localhost:4002/auth/comptes
```

Attendu :

1. Sans token : `401 {"erreur":"Token manquant"}`.
2. Avec un faux token : `401 {"erreur":"Token invalide"}`.
3. Avec le bon token : `200 {"valide":true,"utilisateur":{"id":1,"email":"admin@bibliotheque.ma","role":"admin"}}`.
4. `GET /auth/moi` renvoie le profil (sans mot de passe).
5. `GET /auth/comptes` avec le token admin renvoie la liste des comptes.

Et avec le token de Sara (adhérent, rôle par défaut) :

```bash
TOKEN_SARA=$(curl -s -X POST -H "Content-Type: application/json" \
  -d '{"email":"sara@example.com","motDePasse":"sara123"}' \
  http://localhost:4002/auth/connexion | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
curl -H "Authorization: Bearer $TOKEN_SARA" http://localhost:4002/auth/comptes
```

Attendu : `403 {"erreur":"Accès interdit"}` — on sait qui c'est (Sara), mais elle n'a pas le droit.

## Erreurs fréquentes

- Oublier le mot `Bearer` devant le token dans le header `Authorization` : `401 {"erreur":"Token manquant"}`.
- Utiliser un token expiré : il faut se reconnecter pour en recevoir un nouveau.
- `401` et `403` confondus : 401 = « je ne sais pas qui tu es » (pas de token ou token invalide), 403 = « je sais qui tu es, mais tu n'as pas le droit ».
- Mettre le `SECRET` en dur dans le code en production : il ira dans une variable d'environnement (étape 8).
- Renvoyer le mot de passe (même chiffré) dans une réponse : on ne renvoie jamais `motDePasse`, ni en clair ni en hash.
- Croire que bcrypt « déchiffre » le mot de passe : non, il **compare** les hash. On ne retrouve jamais le mot de passe d'origine.

## À retenir

- Le mot de passe est **haché** (bcryptjs, avec sel), jamais stocké en clair, jamais renvoyé.
- Le token JWT prouve l'identité et le rôle, il expire après 1 heure. Sa structure : `header.payload.signature`, la signature est vérifiée avec le SECRET.
- 401 = non authentifié, 403 = non autorisé.
- Un seul service gère les comptes : auth-service. Les autres services vérifient le token (via `GET /auth/verifier`), ils ne gèrent pas les mots de passe.
- Chiffrement = réversible (on déchiffre avec une clé). Hachage = irréversible (on compare les hash). Bcrypt, c'est du hachage avec sel.
