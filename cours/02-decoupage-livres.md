# Étape 1 : découpage — livres-service

> Statut : **fait.** Premier microservice, découpé à partir du monolithe.

## Objectif

Sortir la gestion des livres du monolithe et en faire un service autonome : **livres-service, port 4000**.

## Ce qu'on construit

Exactement le même code que l'étape 0, mais dans son propre dossier, avec son propre port. Rien ne change dans les routes ni dans les données.

C'est le principe du découpage : on copie, on isole, on change le port. Le code métier ne change pas.

## Commandes

```bash
mkdir livres-service
cd livres-service
npm init -y
npm install express
```

Puis copier les dossiers `data/` et `routes/` du monolithe dans `livres-service/`, et créer le `server.js` ci-dessous.

## Code

Structure du projet :

```text
livres-service/
├── data/
│   └── livres.js        ← les mêmes données (tableau en mémoire)
├── routes/
│   └── livres.js        ← les mêmes 5 routes
├── package.json
└── server.js            ← point d'entrée, port 4000
```

`server.js` — la seule différence avec le monolithe, c'est le port :

```js
// server.js — point d'entrée de livres-service.
// Microservice autonome, port 4000 : il gère seulement les livres.
// Il crée le serveur Express, branche les routes des livres,
// et démarre l'écoute sur le port 4000.

// require : on importe la librairie Express, installée avec npm.
const express = require('express');
// app : notre application Express (le serveur).
const app = express();
// PORT : le port d'écoute du service.
const PORT = 4000;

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

// On démarre le serveur : il écoute les appels sur le port 4000.
app.listen(PORT, () => {
  console.log(`Serveur démarré : http://localhost:${PORT}`);
});
```

Les fichiers `data/livres.js` et `routes/livres.js` sont identiques à ceux de l'étape 0.

Le code complet est aussi dans le dossier [`code/livres-service/`](../code/livres-service/).

## Vérification

```bash
node server.js
```

Attendu : `Serveur démarré : http://localhost:4000`

Puis, dans le navigateur :

- `http://localhost:4000` affiche « API OK ».
- `http://localhost:4000/livres` affiche la liste des livres en JSON.

Les 5 routes fonctionnent exactement comme dans le monolithe, sur le port 4000. Le filtre `req.query` aussi :

```bash
curl "http://localhost:4000/livres?disponible=true"
curl "http://localhost:4000/livres?auteur=camus"
curl http://localhost:4000/route-inconnue
```

Attendu : le filtre ne montre que les livres demandés, et la route inconnue renvoie `404 {"erreur":"Route introuvable"}`.

## Erreurs fréquentes

- Oublier de changer le port : le service démarre sur 3000 et entre en conflit avec le monolithe.
- `EADDRINUSE :::4000` : un autre service tourne déjà sur le port 4000. Un seul serveur par port.
- Tester sur `http://localhost:3000/livres` : c'est l'ancien monolithe, pas le service. Le service est sur 4000.

## À retenir

- Découper, ce n'est pas réécrire : on isole du code qui marche déjà.
- Chaque microservice a son propre port et son propre dossier.
- Le monolithe (3000) et le service (4000) peuvent tourner en même temps, ce sont deux programmes séparés.
