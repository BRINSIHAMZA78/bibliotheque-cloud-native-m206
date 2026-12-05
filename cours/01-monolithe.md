# Étape 0 : le monolithe livres

> Statut : **fait, testé en cours.** C'est le point de départ de toute l'application.

## Objectif

Construire une API REST complète pour gérer les livres d'une bibliothèque, en Node.js et Express, avec les données en mémoire.

## Rappel du Cours 2 : l'API REST en 5 idées

Cette étape est la solution de **l'exercice de 15 minutes du Cours 2** : concevoir l'API REST d'une bibliothèque. Le rappel théorique complet est dans [l'introduction](00-introduction.md) ; voici l'essentiel :

1. **Une API est un intermédiaire et un contrat** : deux systèmes indépendants se parlent sans intervention humaine. Le consommateur envoie un appel, le producteur renvoie une réponse.
2. **REST** (Roy Fielding) est un style architectural — pas une technologie : on demande la **représentation** d'une **ressource**, presque toujours en **JSON**.
3. **Requête = méthode + URL, réponse = données + code.** La méthode dit l'action (le verbe), l'URL nomme la ressource (le nom).
4. **Les 5 méthodes HTTP (RFC 2616)** : GET (lire), POST (créer), PUT (remplacer **tout** l'objet), PATCH (modifier **un champ**), DELETE (supprimer). L'exercice demande 5 appels pour « modifier » un livre : on utilise PUT, qui remplace le livre entier.
5. **Les codes de statut font partie de la réponse** : 200 OK, 201 Created, 400 Bad Request, 404 Not Found, 500 erreur serveur — et 204 No Content, utilisé par notre DELETE : « supprimé, rien à renvoyer ».

> **La règle d'or** : jamais de verbe dans l'URL. Pas de `/supprimerLivre` ni de `/getLivres` : le verbe est déjà dans la méthode HTTP.

**Node.js, en une phrase** : c'est JavaScript côté serveur — le même langage que dans le navigateur, mais pour écrire le serveur. C'est lui qui fait tourner notre API.

## API REST et Express, en détail

Cette section couvre **tout Express** : chaque notion est expliquée avec un exemple concret du projet. C'est la référence du cours — on y revient à chaque étape.

### Ressource et représentation

- Une **ressource**, c'est la chose que l'on demande : un livre, un adhérent, un emprunt. Dans notre projet, la ressource « livres » est nommée par l'URL `/livres`, et un livre précis par `/livres/2`.
- Une **représentation**, c'est la description de l'état de la ressource, renvoyée par l'API. Chez nous, c'est toujours du **JSON** : `{ "id": 2, "titre": "L'Étranger", "auteur": "Albert Camus", "disponible": false }`.
- Le client ne voit jamais le tableau en mémoire du serveur : il ne voit que la représentation JSON. Le serveur peut changer son stockage sans prévenir le client, tant que le JSON reste le même. C'est ça, le contrat.

### JSON

**JSON** (JavaScript Object Notation) est un format de texte pour échanger des données. Il ressemble à un objet JavaScript : des paires `"clé": valeur`, des tableaux `[...]`, des nombres, des chaînes, `true` / `false`, `null`.

Exemple, un livre :

```json
{
  "id": 1,
  "titre": "Le Petit Prince",
  "auteur": "Antoine de Saint-Exupéry",
  "disponible": true
}
```

Dans le code, on passe du texte JSON à l'objet JavaScript avec `JSON.parse(...)`, et de l'objet au texte avec `JSON.stringify(...)`. Express le fait pour nous : `express.json()` lit le JSON reçu, `res.json(...)` renvoie du JSON.

### Les méthodes HTTP

| Méthode | Action | Exemple du projet | Corps de la requête |
| --- | --- | --- | --- |
| GET | Lire | `GET /livres`, `GET /livres/2` | Non |
| POST | Créer | `POST /livres` | Oui, le livre à créer |
| PUT | Remplacer tout l'objet | `PUT /livres/2` | Oui, le livre complet |
| PATCH | Modifier un seul champ | `PATCH /livres/2` avec `{ "disponible": false }` | Oui, le champ à changer |
| DELETE | Supprimer | `DELETE /livres/2` | Non |

PUT remplace **tout** l'objet : si tu n'envoies que le titre, `auteur` et `disponible` deviennent vides. PATCH ne change **qu'un champ**. Dans notre projet, on utilise PUT (comme dans l'exercice du Cours 2, où « modifier » = PUT). Les services internes (emprunts-service) utilisent PUT pour changer `disponible`. Depuis le 05/12, PATCH est aussi implémenté en vrai dans livres-service : `PATCH /livres/2` avec `{ "disponible": false }` ne touche qu'à ce champ.

### Les codes de statut

Le code de statut fait partie de la réponse. C'est lui qui dit si la demande a réussi — avant même de lire le JSON.

| Code | Nom | Quand on le renvoie dans le projet |
| --- | --- | --- |
| 200 | OK | Lecture réussie : `GET /livres`, `GET /livres/2`, `PUT /emprunts/3/retour` |
| 201 | Created | Création réussie : `POST /livres`, `POST /emprunts`, `POST /auth/inscription` |
| 204 | No Content | Suppression réussie, rien à renvoyer : `DELETE /livres/2` |
| 400 | Bad Request | Requête refusée : livre déjà emprunté, JSON invalide, email déjà utilisé, amende déjà créée |
| 401 | Unauthorized | Non authentifié : pas de token, ou token invalide (`GET /emprunts` sans token) |
| 403 | Forbidden | Authentifié, mais pas le droit : un adhérent appelle `GET /auth/comptes` (admin seulement) |
| 404 | Not Found | Ressource absente : `GET /livres/999`, route inconnue |
| 500 | Internal Server Error | Erreur du serveur : une erreur non prévue dans une route |
| 503 | Service Unavailable | Un autre service ne répond pas : la gateway appelle un service arrêté |

**401 et 403 ne veulent pas dire la même chose** : 401 = « je ne sais pas qui tu es » (pas de token, ou token invalide) ; 403 = « je sais qui tu es, mais tu n'as pas le droit ».

### Express, c'est quoi ?

**Express** est une **bibliothèque** JavaScript pour Node.js (pas un langage, pas un serveur à part). Elle organise le serveur : les routes, la lecture du JSON, les paramètres, les erreurs. Sans Express, il faudrait écrire tout ça à la main avec le module `http` natif de Node.js — beaucoup plus de code pour le même résultat.

En production, on met souvent un serveur web classique (Nginx) **devant** Express : Nginx sert les fichiers statiques, Express gère la logique de l'API. Les deux ne font pas le même travail.

### L'application : express(), app.use, app.listen

Trois lignes font tourner le serveur. Elles sont dans `server.js` :

```js
const express = require('express'); // 1. On importe la librairie Express.
const app = express();              // 2. express() crée l'application (le serveur).
app.listen(3000, () => {            // 3. listen démarre l'écoute sur le port 3000.
  console.log('Serveur démarré : http://localhost:3000');
});
```

- `express()` crée **l'application** : c'est elle qui reçoit les appels HTTP et les distribue aux routes.
- `app.use(...)` branche un **middleware** ou un groupe de routes (voir plus bas).
- `app.get(...)`, `app.post(...)`, `app.put(...)`, `app.delete(...)` déclarent des routes directement sur l'application.
- `app.listen(PORT, ...)` démarre le serveur : il écoute les appels sur le port. Sans cette ligne, rien ne répond.

### Le Router et les routes modulaires

Un **Router** est un mini-serveur qui regroupe les routes d'une ressource. Au lieu de tout écrire dans `server.js`, on met les routes des livres dans `routes/livres.js` :

```js
const router = express.Router();   // On crée le Router des livres.
router.get('/', (req, res) => {    // GET /livres : la route '/' du fichier...
  res.json(db.livres);
});
module.exports = router;           // On partage le Router avec server.js.
```

Et dans `server.js`, on le monte sous `/livres` :

```js
const livresRoutes = require('./routes/livres');
app.use('/livres', livresRoutes);  // La route '/' du fichier devient '/livres'.
```

**Routes modulaires** : chaque ressource a son fichier (`routes/livres.js`, `routes/emprunts.js`, `routes/auth.js`...), chaque service a ses données (`data/livres.js`...) et son point d'entrée (`server.js`). C'est cette découpe en fichiers qui permet ensuite de découper en microservices : on copie le dossier, on change le port, le code ne change pas.

### Les middlewares

Un **middleware** est une fonction qui s'exécute **entre** la réception de l'appel et la route. Il reçoit `(req, res, next)` et il a deux choix :

- appeler `next()` : « c'est bon, passe à la suite (le middleware suivant, ou la route) » ;
- répondre lui-même (`res.status(...).json(...)`) : la route ne s'exécute pas.

L'ordre compte : les middlewares s'exécutent dans l'ordre où ils sont branchés avec `app.use(...)`.

**1. `express.json()` — le middleware le plus important du projet.**

```js
app.use(express.json()); // Lit le JSON envoyé par le client (POST / PUT) et le met dans req.body.
```

Sans cette ligne, `req.body` reste vide et les POST/PUT ne reçoivent rien.

**2. Un middleware personnalisé — le journal de la gateway.**

Dans `code/gateway/server.js`, un middleware affiche chaque appel dans le terminal :

```js
function journal(req, res, next) {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next(); // On passe à la suite : le routage vers le service.
}
app.use(journal);
```

**3. Un middleware de protection — `verifierToken` dans auth-service.**

Dans `code/auth-service/routes/auth.js`, le middleware vérifie le token JWT avant la route. S'il est bon, il appelle `next()` ; sinon, il répond 401 et la route ne s'exécute pas. C'est lui qui protège `GET /auth/moi` et `GET /auth/comptes`. (Le détail est dans [l'étape 3](04-auth.md).)

**4. Le middleware 404 — route inconnue.**

Placé **après toutes les routes** dans chaque `server.js`, il ne s'exécute que si aucune route n'a correspondu :

```js
app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});
```

**5. Le middleware d'erreur — 400 et 500.**

Il se reconnaît à ses **4 arguments** `(err, req, res, next)`. Il s'exécute quand une route appelle `next(err)`, ou quand `express.json()` reçoit du JSON invalide :

```js
app.use((err, req, res, next) => {
  console.error(err.message);
  const statut = err.status || 500; // 400 pour un JSON invalide, sinon 500.
  const message = statut === 400 ? 'JSON invalide' : 'Erreur serveur';
  res.status(statut).json({ erreur: message });
});
```

### req : params, query, body

`req` (la requête) porte tout ce que le client a envoyé. Trois endroits, trois usages :

| Propriété | D'où ça vient | Exemple du projet |
| --- | --- | --- |
| `req.params` | La partie `:id` de l'URL | `GET /livres/2` → `req.params.id` vaut `"2"` (une chaîne, d'où `parseInt`) |
| `req.query` | Après le `?` dans l'URL | `GET /livres?disponible=true` → `req.query.disponible` vaut `"true"` (une chaîne) |
| `req.body` | Le JSON envoyé (POST / PUT) | `POST /livres` avec `{ "titre": "..." }` → `req.body.titre` |

Exemples concrets, dans `routes/livres.js` :

```js
// req.params : l'id est dans l'URL.
router.get('/:id', (req, res) => {
  const livre = db.livres.find(l => l.id === parseInt(req.params.id));
  // ...
});

// req.query : le filtre est après le "?" dans l'URL.
router.get('/', (req, res) => {
  const resultat = db.livres.filter((l) => {
    // ?disponible=true : on ne garde que les livres disponibles.
    if (req.query.disponible !== undefined) {
      if (l.disponible !== (req.query.disponible === 'true')) return false;
    }
    return true;
  });
  res.json(resultat);
});

// req.body : les données sont dans le JSON envoyé.
router.post('/', (req, res) => {
  const nouveauLivre = { id: db.prochainId++, titre: req.body.titre, auteur: req.body.auteur, disponible: true };
  // ...
});
```

Attention : `req.query` et `req.params` arrivent **toujours en chaînes de caractères**. `"true"` n'est pas `true`, `"2"` n'est pas `2` — d'où les conversions (`=== 'true'`, `parseInt`).

### res : json, status, send

`res` (la réponse) est ce que le serveur renvoie. Trois méthodes à connaître :

| Méthode | Ce qu'elle fait | Exemple du projet |
| --- | --- | --- |
| `res.json(objet)` | Renvoie l'objet en JSON (code 200 par défaut) | `res.json(db.livres)` |
| `res.status(code)` | Change le code de statut (à chaîner avant `json` ou `send`) | `res.status(201).json(nouveauLivre)` |
| `res.send(texte)` | Renvoie du texte brut | `res.send('API OK')`, `res.status(204).send()` (corps vide) |

`res.status(201).json(...)` se lit : « code 201, et voici le JSON ». L'ordre est toujours : `status` d'abord, puis `json` ou `send`.

### Tester avec curl

`curl` envoie des appels HTTP depuis le terminal. C'est l'outil de test du cours (Postman ou Thunder Client dans VS Code font la même chose, avec une interface).

```bash
# GET : lire (le navigateur sait le faire aussi).
curl http://localhost:3000/livres
curl http://localhost:3000/livres/1
curl "http://localhost:3000/livres?disponible=true"

# POST : créer (-X POST, -H pour dire qu'on envoie du JSON, -d pour les données).
curl -X POST -H "Content-Type: application/json" \
  -d '{"titre":"Le Hobbit","auteur":"J. R. R. Tolkien"}' \
  http://localhost:3000/livres

# PUT : remplacer.
curl -X PUT -H "Content-Type: application/json" \
  -d '{"titre":"Le Hobbit","auteur":"J. R. R. Tolkien","disponible":true}' \
  http://localhost:3000/livres/4

# DELETE : supprimer (204, corps vide).
curl -X DELETE http://localhost:3000/livres/4

# Voir le code de statut : -i affiche les headers, -w affiche le code seul.
curl -i http://localhost:3000/livres/999
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/livres/999
```

## Ce qu'on construit

Un serveur Express, port 3000, avec 5 routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/livres` | Lister tous les livres |
| GET | `/livres/:id` | Afficher un livre |
| POST | `/livres` | Ajouter un livre |
| PUT | `/livres/:id` | Remplacer un livre |
| DELETE | `/livres/:id` | Supprimer un livre |

## Commandes

À faire chez soi, avec connexion (pas d'internet en salle). On construit le monolithe pas à pas, une commande à la fois. Chaque commande est expliquée : ce qu'elle fait, et ce que tu dois voir après.

**Étape 1 — Va dans le dossier du projet :**

```bash
cd bibliotheque
```

- Ce que fait la commande : elle entre dans le dossier `bibliotheque`, créé dans l'introduction.
- Ce que tu dois voir : rien (silence = ça a marché). Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque`.

**Étape 2 — Crée le dossier du monolithe :**

```bash
mkdir bibliotheque-api
```

- Ce que fait la commande : elle crée un dossier qui s'appelle `bibliotheque-api`. C'est le dossier du monolithe (étape 0).
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `bibliotheque-api` dans la liste.

**Étape 3 — Entre dans ce dossier :**

```bash
cd bibliotheque-api
```

- Ce que fait la commande : elle entre dans le dossier `bibliotheque-api`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque-api`.

**Étape 4 — Crée le fichier package.json :**

```bash
npm init -y
```

- Ce que fait la commande : `npm init` crée le fichier `package.json`, la carte d'identité du projet (son nom, sa version, ses librairies). L'option `-y` veut dire « oui à toutes les questions » : npm remplit tout seul, sans rien te demander.
- Ce que tu dois voir : une ligne `Wrote to .../package.json:` puis le contenu du fichier. Vérifie avec `ls` : `package.json` doit apparaître.

**Étape 5 — Installe Express :**

```bash
npm install express@4.21.2
```

- Ce que fait la commande : `npm install` télécharge la librairie Express depuis internet et l'installe dans le dossier `node_modules/`. Elle ajoute aussi Express dans `package.json` (dans `dependencies`). On installe la version `4.21.2`, celle du cours (la version 5 change des choses, on reste sur la 4).
- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages` (le nombre exact peut être différent chez toi, c'est normal). Vérifie avec `ls` : tu dois voir `node_modules` et `package-lock.json` en plus de `package.json`.

**Étape 6 — Crée les dossiers `data` et `routes` :**

```bash
mkdir data routes
```

- Ce que fait la commande : `mkdir` avec deux noms crée deux dossiers d'un coup : `data` (les données) et `routes` (les routes).
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `data` et `routes`.

**Étape 7 — Crée les 3 fichiers :**

Dans VS Code, ouvre le dossier `bibliotheque-api` (Fichier > Ouvrir un dossier), puis crée les fichiers : clic droit dans l'explorateur > Nouveau fichier. Crée `server.js` (à la racine), `data/livres.js` (dans le dossier `data`) et `routes/livres.js` (dans le dossier `routes`).

Ou, dans le terminal (la commande `touch` crée un fichier vide) :

```bash
touch server.js data/livres.js routes/livres.js
```

- Ce que fait la commande : elle crée les 3 fichiers, vides pour l'instant.
- Ce que tu dois voir : rien. Vérifie avec `ls data` et `ls routes` : tu dois voir `livres.js` dans chaque dossier.

Ensuite, copie le code de la section ci-dessous dans chaque fichier : le code de `server.js` dans `server.js`, celui de `data/livres.js` dans `data/livres.js`, celui de `routes/livres.js` dans `routes/livres.js`.

**Étape 8 — Lance le serveur :**

```bash
node server.js
```

- Ce que fait la commande : `node` lance le programme `server.js`. Le serveur démarre et écoute les appels sur le port 3000.
- Ce que tu dois voir : `Serveur démarré : http://localhost:3000`. Le terminal est maintenant bloqué : il affiche les messages du serveur. C'est normal. Pour arrêter le serveur : `Ctrl+C`.

> Astuce : `npm start` fait la même chose que `node server.js` (le script `start` est défini dans `package.json`).

## Code

Structure du projet :

```text
bibliotheque-api/
├── data/
│   └── livres.js        ← les données (tableau de livres en mémoire)
├── routes/
│   └── livres.js        ← les 5 routes des livres
├── package.json
└── server.js            ← point d'entrée : démarre le serveur
```

`server.js` :

```js
// server.js — point d'entrée de l'API livres (monolithe).
// Il crée le serveur Express, branche les routes des livres,
// et démarre l'écoute sur le port 3000.

// require : on importe la librairie Express, installée avec npm.
const express = require('express');
// app : notre application Express (le serveur).
const app = express();
// PORT : le port d'écoute du serveur.
const PORT = 3000;

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

// On importe les routes des livres, définies dans routes/livres.js.
const livresRoutes = require('./routes/livres');
// Toutes les routes du fichier sont montées sous /livres.
// Exemple : la route '/' du fichier devient '/livres'.
app.use('/livres', livresRoutes);

// Route de test : prouve que le serveur répond.
app.get('/', (req, res) => {
  res.send('API OK');
});

// 404 : aucune route n'a répondu (URL inconnue).
// Ce middleware est placé après toutes les routes : il ne s'exécute que si aucune route n'a correspondu.
app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});

// Middleware d'erreur : il reçoit les erreurs (4 arguments : err, req, res, next).
// Il s'exécute quand une route appelle next(err),
// ou quand express.json() reçoit du JSON invalide (400).
app.use((err, req, res, next) => {
  // console.error : on affiche l'erreur dans le terminal, pour déboguer.
  console.error(err.message);
  // err.status : le code de l'erreur (400 pour un JSON invalide), sinon 500.
  const statut = err.status || 500;
  const message = statut === 400 ? 'JSON invalide' : 'Erreur serveur';
  res.status(statut).json({ erreur: message });
});

// On démarre le serveur : il écoute les appels sur le port 3000.
app.listen(PORT, () => {
  console.log(`Serveur démarré : http://localhost:${PORT}`);
});
```

`data/livres.js` :

```js
// data/livres.js — les données de l'API, en mémoire.
// Pas de base de données pour l'instant : les livres sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// db : un seul objet qui contient tout.
// livres : le tableau des livres. prochainId : le prochain id à donner.
const db = {
  livres: [
    { id: 1, titre: 'Le Petit Prince', auteur: 'Antoine de Saint-Exupéry', disponible: true },
    { id: 2, titre: "L'Étranger", auteur: 'Albert Camus', disponible: false },
    { id: 3, titre: '1984', auteur: 'George Orwell', disponible: true }
  ],
  prochainId: 4
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/livres.js le récupère avec require('../data/livres').
module.exports = db;
```

`routes/livres.js` :

```js
// routes/livres.js — les 5 routes de l'API livres.
// Chaque route = une méthode HTTP + une URL + une action.

// require : on importe Express.
const express = require('express');
// Router : un mini-serveur qui regroupe les routes des livres.
// server.js le monte sous /livres.
const router = express.Router();
// On importe les données partagées (le tableau des livres).
const db = require('../data/livres');

// GET /livres — lister tous les livres.
// On peut filtrer avec req.query : /livres?disponible=true ne montre que les livres disponibles,
// /livres?auteur=Camus ne montre que les livres de Camus.
// 200 (OK) : la réponse contient le tableau, en JSON.
router.get('/', (req, res) => {
  // req.query : les paramètres après le "?" dans l'URL (?disponible=true).
  // Ils arrivent toujours en chaînes de caractères ("true", pas true).
  const resultat = db.livres.filter((l) => {
    // ?disponible=true : on ne garde que les livres disponibles.
    // ?disponible=false : on ne garde que les livres empruntés.
    if (req.query.disponible !== undefined) {
      const voulu = req.query.disponible === 'true';
      if (l.disponible !== voulu) return false;
    }
    // ?auteur=Camus : on ne garde que les livres de Camus.
    // toLowerCase() : on compare sans tenir compte des majuscules/minuscules.
    // includes : le nom de l'auteur contient-il le texte cherché ?
    if (req.query.auteur !== undefined) {
      const cherche = req.query.auteur.toLowerCase();
      if (!l.auteur.toLowerCase().includes(cherche)) return false;
    }
    return true;
  });
  res.json(resultat);
});

// GET /livres/:id — afficher un seul livre.
// :id est un paramètre de l'URL : /livres/2 donne id = "2".
// req.params.id : la valeur dans l'URL. req.body : les données envoyées par le client (ici, il n'y en a pas).
router.get('/:id', (req, res) => {
  // parseInt : l'id dans l'URL est une chaîne ("2"), on le transforme en nombre (2).
  // find : cherche le premier livre dont l'id correspond. Il renvoie undefined si aucun livre ne correspond.
  const livre = db.livres.find(l => l.id === parseInt(req.params.id));
  // Si le livre n'existe pas : 404 (Not Found), avec un message d'erreur en JSON.
  if (!livre) {
    return res.status(404).json({ erreur: 'Livre introuvable' });
  }
  res.json(livre);
});

// POST /livres — ajouter un livre.
// Les données du nouveau livre arrivent dans req.body (le JSON envoyé par le client).
router.post('/', (req, res) => {
  // prochainId++ : on donne l'id libre, puis on l'augmente de 1 pour le prochain livre.
  // Un livre créé est disponible par défaut.
  const nouveauLivre = {
    id: db.prochainId++,
    titre: req.body.titre,
    auteur: req.body.auteur,
    disponible: true
  };
  // push : on ajoute le nouveau livre à la fin du tableau.
  db.livres.push(nouveauLivre);
  // 201 (Created) : la ressource vient d'être créée. On renvoie le livre créé.
  res.status(201).json(nouveauLivre);
});

// PUT /livres/:id — remplacer un livre.
// On écrase les champs avec les nouvelles valeurs reçues dans req.body.
router.put('/:id', (req, res) => {
  const livre = db.livres.find(l => l.id === parseInt(req.params.id));
  if (!livre) {
    return res.status(404).json({ erreur: 'Livre introuvable' });
  }
  livre.titre = req.body.titre;
  livre.auteur = req.body.auteur;
  livre.disponible = req.body.disponible;
  // 200 (OK) : on renvoie le livre modifié.
  res.json(livre);
});

// DELETE /livres/:id — supprimer un livre.
router.delete('/:id', (req, res) => {
  // findIndex : comme find, mais il renvoie la position du livre dans le tableau (-1 si absent).
  const index = db.livres.findIndex(l => l.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ erreur: 'Livre introuvable' });
  }
  // splice : on retire 1 élément du tableau, à la position trouvée.
  db.livres.splice(index, 1);
  // 204 (No Content) : supprimé, rien à renvoyer. On envoie une réponse vide.
  res.status(204).send();
});

// module.exports : on partage le router avec server.js.
module.exports = router;
```

Le code complet est aussi dans le dossier [`code/monolithe/`](../code/monolithe/).

## Vérification

Démarrer le serveur :

```bash
node server.js
```

Attendu dans le terminal : `Serveur démarré : http://localhost:3000`

Puis, dans le navigateur :

- `http://localhost:3000` affiche « API OK ».
- `http://localhost:3000/livres` affiche la liste des livres en JSON.

Et avec curl — dans un **deuxième terminal** (Terminal > Nouveau terminal), car le terminal du serveur est bloqué :

```bash
curl http://localhost:3000/livres
curl http://localhost:3000/livres/1
curl http://localhost:3000/livres/999
curl "http://localhost:3000/livres?disponible=true"
curl "http://localhost:3000/livres?auteur=camus"
curl http://localhost:3000/route-inconnue
```

Attendu :

- `GET /livres/999` renvoie `404` avec `{"erreur":"Livre introuvable"}`.
- `GET /livres?disponible=true` ne montre que « Le Petit Prince » et « 1984 ».
- `GET /route-inconnue` renvoie `404` avec `{"erreur":"Route introuvable"}` (le middleware 404).

Pour POST, PUT et DELETE, le navigateur ne suffit pas : utiliser curl (voir plus haut) ou Postman / Thunder Client dans VS Code. Et pour tester le middleware d'erreur :

```bash
curl -X POST -H "Content-Type: application/json" -d '{titre:' http://localhost:3000/livres
```

Attendu : `400` avec `{"erreur":"JSON invalide"}`.

Pour arrêter le serveur : retourne dans le terminal du serveur et tape `Ctrl+C`.

## Erreurs fréquentes

- `Cannot find module 'express'` : `npm install express@4.21.2` n'a pas été fait, ou pas dans le bon dossier.
- `EADDRINUSE :::3000` : le port est déjà pris. Fermer l'ancien terminal, ou changer `PORT`.
- `req.body` vide : la ligne `app.use(express.json())` a été oubliée.
- Données perdues après redémarrage : normal, elles sont en mémoire. La persistance MongoDB arrive à l'étape 7.
- PUT attend l'objet complet : si tu n'envoies que le titre, `auteur` et `disponible` deviennent vides. Pour changer un seul champ, c'est PATCH.
- `req.query.disponible` vaut `"true"` (une chaîne), pas `true` : comparer avec `=== 'true'`, sinon le filtre ne marche jamais.
- Le middleware 404 placé **avant** les routes : il intercepte tout, aucune route ne répond plus. Il doit être après.

## À retenir

- Une API REST : une ressource (`/livres`), une méthode HTTP par action (GET, POST, PUT, PATCH, DELETE). PUT remplace tout l'objet, PATCH modifie un seul champ.
- `express.json()` est obligatoire pour lire le JSON envoyé en POST et PUT.
- Le code de statut fait partie de la réponse : 200 OK, 201 créé, 400 requête mal formée, 401 non authentifié, 403 non autorisé, 404 introuvable, 204 supprimé sans contenu, 500 erreur serveur, 503 service indisponible.
- Express : `express()` crée l'application, `app.listen()` la démarre, `Router` regroupe les routes d'une ressource, les middlewares s'exécutent dans l'ordre (`next()` passe à la suite).
- `req.params` (l'id dans l'URL), `req.query` (après le `?`), `req.body` (le JSON envoyé) — et `res.json()` + `res.status()` pour répondre.
- Le middleware 404 est placé après les routes, le middleware d'erreur a 4 arguments `(err, req, res, next)`.
