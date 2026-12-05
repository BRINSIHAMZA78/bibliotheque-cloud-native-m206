# Étape 6 : gateway

> Statut : **fait, testé.** La porte d'entrée unique de l'application, construite et vérifiée avec curl.

## Objectif

Créer la **gateway, port 3000** : une seule porte d'entrée pour toute l'application. Le client ne parle qu'à la gateway, c'est elle qui route chaque appel vers le bon service — et qui vérifie le token JWT avant de faire suivre les appels protégés.

## Ce qu'on construit

Aujourd'hui, le client doit connaître tous les ports : 4000 pour les livres, 4001 pour les emprunts, 4002 pour l'auth, 4003 pour les adhérents, 4004 pour les paiements, 4005 pour les notifications. C'est fragile : si un port change, tous les clients cassent.

Avec la gateway, le client ne connaît qu'un seul port : **3000**. La gateway fait suivre l'appel au bon service, puis renvoie la réponse au client.

```mermaid
flowchart TD
    Client["Client : navigateur, curl, Postman"] --> GW["Gateway : port 3000<br/>point d'entrée unique"]
    GW --> L["livres-service : 4000<br/>catalogue"]
    GW --> E["emprunts-service : 4001<br/>emprunts et retours"]
    GW --> A["auth-service : 4002<br/>comptes et JWT"]
    GW --> AD["adherents-service : 4003<br/>adhérents"]
    GW --> P["paiement-service : 4004<br/>amendes en MAD"]
    GW --> N["notification-service : 4005<br/>rappels"]
    E -.->|GET /livres/:id<br/>PUT /livres/:id| L
    E -.->|GET /adherents/:id| AD
    P -.->|GET /emprunts/:id| E
    N -.->|GET /emprunts| E
    GW -.->|GET /auth/verifier| A
```

Les flèches en pointillés sont les appels entre services (en HTTP). Les flèches pleines sont les appels du client vers la gateway, puis de la gateway vers les services.

## Table de routage

| Chemin sur la gateway | Service | Port |
| --- | --- | --- |
| `/livres` | livres-service | 4000 |
| `/emprunts` | emprunts-service | 4001 |
| `/auth` | auth-service | 4002 |
| `/adherents` | adhérents-service | 4003 |
| `/paiement` | paiement-service | 4004 |
| `/notifications` | notification-service | 4005 |

Exemple : `GET http://localhost:3000/livres` → la gateway appelle `GET http://localhost:4000/livres` et renvoie la réponse.

## Comment la gateway protège les routes

Toutes les routes ne demandent pas un token. Les règles :

| Route | Token ? | Pourquoi |
| --- | --- | --- |
| `/auth/*` (inscription, connexion, vérification) | Non | On ne peut pas demander un token pour s'inscrire ou se connecter |
| `GET /livres` et `GET /livres/:id` | Non | Le catalogue est public, visible par tout le monde |
| Tout le reste (`POST /livres`, `/emprunts`, `/adherents`, `/paiement`, `/notifications`, ...) | Oui | Il faut être connecté |

Pour vérifier le token, la gateway ne le vérifie pas elle-même : elle appelle **auth-service** (`GET /auth/verifier`, étape 3). C'est auth-service qui connaît le SECRET et qui sait vérifier la signature.

```mermaid
flowchart TD
    A["Client : GET /emprunts<br/>Authorization: Bearer TOKEN"] --> B["Gateway : route publique ?<br/>/auth ou GET /livres"]
    B -->|Oui| C["Pas de token demandé"]
    B -->|Non| D["Token présent ?"]
    D -->|Non| E["401 : Token manquant"]
    D -->|Oui| F["Gateway : GET /auth/verifier<br/>token transmis"]
    F --> G["auth-service : jwt.verify"]
    G -->|Invalide| H["401 : Token invalide"]
    G -->|Valide| I["Gateway : fetch vers<br/>emprunts-service : 4001"]
    C --> I
    I --> J["Service : réponse<br/>200, 201, 204 ou 404"]
    J --> K["204 ?"]
    K -->|Oui| L["Renvoie 204 sans<br/>appeler .json()"]
    K -->|Non| M["Renvoie le même<br/>code et le JSON"]
    L --> N["Client : réponse"]
    M --> N
```

## Les 3 pièges de la gateway

**1. Faire suivre le header `Authorization`.** Sans le token, les routes protégées derrière la gateway répondent 401 — même si le client a bien envoyé son token à la gateway. La gateway doit copier le header dans l'appel vers le service.

**2. Gérer le 204 (corps vide).** Après un DELETE, le service renvoie `204` avec un corps vide. Appeler `.json()` sur un corps vide **plante**. La gateway doit tester le code 204 **avant** de lire le JSON, et renvoyer 204 sans corps.

**3. Ne pas planter quand un service est arrêté.** Si le service appelé ne répond pas, `fetch` lance une erreur. Sans `try / catch`, la gateway plante. Avec `try / catch`, elle renvoie `503 {"erreur":"Service indisponible"}` et continue de tourner.

## Commandes

À faire chez soi, avec connexion (pas d'internet en salle).

**Étape 1 — Retourne dans le dossier du projet :**

```bash
cd ..
```

- Ce que fait la commande : `cd ..` remonte d'un dossier. Tu étais dans `notification-service`, tu reviens dans `bibliotheque`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque`.

**Étape 2 — Crée le dossier de la gateway :**

```bash
mkdir gateway
```

- Ce que fait la commande : elle crée un dossier qui s'appelle `gateway`, à côté des autres.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `gateway` dans la liste.

**Étape 3 — Entre dans ce dossier :**

```bash
cd gateway
```

- Ce que fait la commande : elle entre dans le dossier `gateway`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `gateway`.

**Étape 4 — Crée le fichier package.json :**

```bash
npm init -y
```

- Ce que fait la commande : elle crée `package.json` (la carte d'identité de la gateway).
- Ce que tu dois voir : une ligne `Wrote to .../package.json:` puis le contenu du fichier.

**Étape 5 — Installe Express :**

```bash
npm install express@4.21.2
```

- Ce que fait la commande : elle télécharge Express (version 4.21.2, celle du cours) et l'installe dans `node_modules/`.
- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages`. Vérifie avec `ls` : `node_modules` et `package-lock.json` doivent apparaître.

**Étape 6 — Crée le fichier `server.js` :**

Dans VS Code, crée un fichier `server.js` dans `gateway` (ou `touch server.js` dans le terminal), puis copie le code de la section ci-dessous. La gateway n'a ni dossier `data/` ni dossier `routes/` : elle ne possède aucune donnée et aucune route métier. Tout est dans `server.js`.

**Étape 7 — Lance la gateway pour vérifier :**

```bash
node server.js
```

- Ce que tu dois voir : `Gateway démarrée : http://localhost:3000`. Arrête-la avec `Ctrl+C`.

## Code

Structure du projet :

```text
gateway/
├── package.json
└── server.js            ← tout est ici : journal, protection, routage
```

La gateway n'a ni `data/` ni `routes/` : elle ne possède aucune donnée et aucune route métier. Tout est dans `server.js`.

`server.js` :

```js
// server.js — la gateway, point d'entrée unique de l'application (port 3000).
// Le client ne parle qu'à la gateway : c'est elle qui route chaque appel vers le bon service,
// puis renvoie la réponse au client. Elle ne fait pas de métier : elle route, elle ne décide rien.

// require : on importe la librairie Express, installée avec npm.
const express = require('express');
// app : notre application Express (le serveur).
const app = express();
// PORT : le port d'écoute de la gateway.
const PORT = 3000;

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

// ---------------------------------------------------------------------------
// Middleware personnalisé : le journal.
// Il affiche chaque appel dans le terminal, puis passe au suivant avec next().
// next() veut dire : "c'est bon, passe à la suite (la route)".
// ---------------------------------------------------------------------------
function journal(req, res, next) {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
}
app.use(journal);

// Table de routage : chemin -> adresse du service.
// Pour ajouter un service, on ajoute une ligne ici.
const routes = {
  '/livres': 'http://localhost:4000',
  '/emprunts': 'http://localhost:4001',
  '/auth': 'http://localhost:4002',
  '/adherents': 'http://localhost:4003',
  '/paiement': 'http://localhost:4004',
  '/notifications': 'http://localhost:4005'
};

// ---------------------------------------------------------------------------
// Middleware de protection : il vérifie le token JWT avant de faire suivre l'appel.
// Il est créé par chemin : proteger('/livres') ne protège que les appels /livres.
// ---------------------------------------------------------------------------
// Règles :
// - /auth est public : on ne peut pas demander un token pour s'inscrire ou se connecter.
// - GET /livres et GET /livres/:id sont publics : le catalogue est visible par tout le monde.
// - Tout le reste exige un token valide, vérifié par auth-service (GET /auth/verifier).
function proteger(chemin) {
  return async (req, res, next) => {
    // 1. Les routes publiques passent sans token.
    if (chemin === '/auth') {
      return next();
    }
    if (chemin === '/livres' && req.method === 'GET') {
      return next();
    }
    // 2. Les autres routes exigent un token dans le header Authorization.
    // Le token arrive sous la forme "Bearer <token>".
    const token = req.headers.authorization;
    if (!token) {
      // 401 (Unauthorized) : on ne sait pas qui tu es, pas de token.
      return res.status(401).json({ erreur: 'Token manquant' });
    }
    try {
      // 3. On demande à auth-service de vérifier le token (appel HTTP, port 4002).
      // On fait suivre le header Authorization tel quel.
      const reponse = await fetch('http://localhost:4002/auth/verifier', {
        headers: { Authorization: token }
      });
      // reponse.ok est faux quand auth-service répond 401 : le token est invalide ou expiré.
      if (!reponse.ok) {
        return res.status(401).json({ erreur: 'Token invalide' });
      }
      // Le token est valide : on passe à la suite (le routage vers le service).
      next();
    } catch (err) {
      // fetch a échoué : auth-service ne répond pas (arrêté, mauvais port).
      console.error(err.message);
      res.status(503).json({ erreur: 'Service auth indisponible' });
    }
  };
}

// Pour chaque chemin, on fait suivre l'appel au bon service.
// Object.entries : on parcourt la table, une ligne à la fois.
for (const [chemin, adresse] of Object.entries(routes)) {
  // proteger(chemin) s'exécute avant le routage : il vérifie le token, ou laisse passer.
  app.use(chemin, proteger(chemin), async (req, res) => {
    try {
      // req.originalUrl : l'URL complète demandée par le client (par exemple /livres/2).
      const url = adresse + req.originalUrl;
      // On fait suivre le token JWT s'il y en a un :
      // sans lui, les routes protégées derrière la gateway refuseraient l'appel avec 401.
      const headers = { 'Content-Type': 'application/json' };
      if (req.headers.authorization) {
        headers.Authorization = req.headers.authorization;
      }
      const reponse = await fetch(url, {
        // On garde la même méthode que le client (GET, POST, PUT, DELETE).
        method: req.method,
        headers,
        // GET et DELETE n'ont pas de corps à envoyer : body reste undefined.
        // Pour POST et PUT, on fait suivre le JSON reçu.
        body: ['GET', 'DELETE'].includes(req.method) ? undefined : JSON.stringify(req.body)
      });
      // 204 (No Content) : le service n'a rien renvoyé (par exemple après un DELETE).
      // Il n'y a pas de JSON à lire : on renvoie juste le code, sans appeler .json().
      // .json() sur un corps vide planterait : c'est l'erreur à ne jamais faire.
      if (reponse.status === 204) {
        return res.status(204).send();
      }
      // text() : on lit la réponse en texte d'abord.
      // Si le texte est vide, on renvoie juste le code. Sinon, on le transforme en JSON.
      const texte = await reponse.text();
      if (!texte) {
        return res.status(reponse.status).send();
      }
      const donnees = JSON.parse(texte);
      // On renvoie au client le même code de statut que le service.
      res.status(reponse.status).json(donnees);
    } catch (err) {
      // fetch a échoué : le service appelé ne répond pas (arrêté, mauvais port).
      // La gateway ne plante pas : elle renvoie 503.
      console.error(err.message);
      res.status(503).json({ erreur: 'Service indisponible' });
    }
  });
}

// Route de test : prouve que la gateway répond.
app.get('/', (req, res) => {
  res.json({ message: 'Gateway OK', services: routes });
});

// 404 : aucune route n'a répondu (URL inconnue).
app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});

// Middleware d'erreur : il reçoit les erreurs (4 arguments : err, req, res, next).
app.use((err, req, res, next) => {
  console.error(err.message);
  const statut = err.status || 500;
  const message = statut === 400 ? 'JSON invalide' : 'Erreur serveur';
  res.status(statut).json({ erreur: message });
});

// On démarre la gateway : elle écoute les appels sur le port 3000.
app.listen(PORT, () => {
  console.log(`Gateway démarrée : http://localhost:${PORT}`);
});
```

Le code complet est aussi dans le dossier [`code/gateway/`](../code/gateway/).

## Comment lancer

Un terminal par service, puis la gateway **en dernier** (elle appelle les services). Chaque terminal s'ouvre dans le dossier `bibliotheque`.

**Terminal 1 — livres-service (port 4000) :**

```bash
cd livres-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4000`.

**Terminal 2 — emprunts-service (port 4001) :**

```bash
cd emprunts-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4001`.

**Terminal 3 — auth-service (port 4002) :**

```bash
cd auth-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4002`.

**Terminal 4 — adhérents-service (port 4003) :**

```bash
cd adherents-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4003`.

**Terminal 5 — paiement-service (port 4004) :**

```bash
cd paiement-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4004`.

**Terminal 6 — notification-service (port 4005) :**

```bash
cd notification-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4005`.

**Terminal 7 — gateway (port 3000), en dernier :**

```bash
cd gateway
node server.js
```

- Ce que tu dois voir : `Gateway démarrée : http://localhost:3000`.

Attention : le monolithe (étape 0) utilise aussi le port 3000. On ne peut pas faire tourner le monolithe et la gateway en même temps — la gateway **remplace** le monolithe comme point d'entrée.

## Vérification

```bash
# La gateway répond
curl http://localhost:3000/

# Le catalogue est public (sans token)
curl http://localhost:3000/livres
curl http://localhost:3000/livres/1

# Les routes protégées sans token : 401
curl http://localhost:3000/emprunts
curl http://localhost:3000/adherents

# Avec un token (récupéré par POST /auth/connexion, voir étape 3)
TOKEN=$(curl -s -X POST -H "Content-Type: application/json" \
  -d '{"email":"admin@bibliotheque.ma","motDePasse":"admin123"}' \
  http://localhost:3000/auth/connexion | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/emprunts
curl -H "Authorization: Bearer faux.token.ici" http://localhost:3000/emprunts
```

Attendu :

1. `GET /` renvoie `{"message":"Gateway OK","services":{...}}`.
2. `GET /livres` et `GET /livres/1` renvoient `200`, sans token.
3. `GET /emprunts` sans token renvoie `401 {"erreur":"Token manquant"}`.
4. `GET /emprunts` avec le bon token renvoie `200` (la liste des emprunts).
5. `GET /emprunts` avec un faux token renvoie `401 {"erreur":"Token invalide"}`.

Et le test du 204 et du 503 :

```bash
# DELETE via la gateway : 204, corps vide (la preuve que .json() n'est pas appelé sur du vide).
curl -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:3000/livres/3 -i

# Arrêter livres-service (Ctrl+C dans son terminal), puis :
curl http://localhost:3000/livres
```

Attendu : le DELETE renvoie `HTTP/1.1 204 No Content` sans corps. Avec livres-service arrêté, `GET /livres` renvoie `503 {"erreur":"Service indisponible"}` — et la gateway continue de tourner (les autres routes répondent toujours).

## Erreurs fréquentes

- Oublier de démarrer un service : la gateway renvoie 503, c'est normal, le service est absent.
- Mettre de la logique métier dans la gateway : elle route, elle ne décide rien (pas de calcul d'amende, pas de vérification de disponibilité).
- Appeler les services directement en contournant la gateway : en production, seuls les ports de la gateway sont exposés, les autres sont internes.
- Oublier de faire suivre le header `Authorization` : sans le token, les routes protégées répondent 401 derrière la gateway.
- Appeler `.json()` sur une réponse 204 : le corps est vide, ça plante. Toujours tester le code 204 avant.
- Faire tourner le monolithe et la gateway en même temps : les deux veulent le port 3000, le deuxième plante avec `EADDRINUSE`.

## À retenir

- La gateway est le seul point d'entrée. Le client connaît un seul port : 3000.
- Elle route, elle ne fait pas de métier.
- Si un service change de port, on change une ligne dans la gateway, pas tous les clients.
- La gateway fait suivre le token JWT, vérifie le token via auth-service, et gère le 204 (DELETE) sans essayer de lire du JSON vide.
- Un service arrêté = 503, pas un plantage de la gateway.
