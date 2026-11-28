# Étape 0 : le monolithe livres

> Statut : **fait, testé en cours.** C'est le point de départ de toute l'application.

## Objectif

Construire une API REST complète pour gérer les livres d'une bibliothèque, en Node.js et Express, avec les données en mémoire.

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

À faire chez soi, avec connexion (pas d'internet en salle) :

```bash
mkdir bibliotheque-api
cd bibliotheque-api
npm init -y
npm install express
```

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
const express = require('express');
const app = express();
const PORT = 3000;

// Pour lire le JSON envoyé en POST / PUT (sans cette ligne, req.body est vide)
app.use(express.json());

const livresRoutes = require('./routes/livres');
app.use('/livres', livresRoutes);

// Route de test : prouve que le serveur répond
app.get('/', (req, res) => {
  res.send('API OK');
});

app.listen(PORT, () => {
  console.log(`Serveur démarré : http://localhost:${PORT}`);
});
```

`data/livres.js` :

```js
// Données en mémoire : elles repartent à zéro à chaque redémarrage.
// La base MongoDB viendra après le découpage.
const db = {
  livres: [
    { id: 1, titre: 'Le Petit Prince', auteur: 'Antoine de Saint-Exupéry', disponible: true },
    { id: 2, titre: "L'Étranger", auteur: 'Albert Camus', disponible: false },
    { id: 3, titre: '1984', auteur: 'George Orwell', disponible: true }
  ],
  prochainId: 4
};

module.exports = db;
```

`routes/livres.js` :

```js
const express = require('express');
const router = express.Router();
const db = require('../data/livres');

// GET /livres — lister tous les livres
router.get('/', (req, res) => {
  res.json(db.livres);
});

// GET /livres/:id — afficher un livre
router.get('/:id', (req, res) => {
  const livre = db.livres.find(l => l.id === parseInt(req.params.id));
  if (!livre) {
    return res.status(404).json({ erreur: 'Livre introuvable' });
  }
  res.json(livre);
});

// POST /livres — ajouter un livre
router.post('/', (req, res) => {
  const nouveauLivre = {
    id: db.prochainId++,
    titre: req.body.titre,
    auteur: req.body.auteur,
    disponible: true
  };
  db.livres.push(nouveauLivre);
  res.status(201).json(nouveauLivre);
});

// PUT /livres/:id — remplacer un livre
router.put('/:id', (req, res) => {
  const livre = db.livres.find(l => l.id === parseInt(req.params.id));
  if (!livre) {
    return res.status(404).json({ erreur: 'Livre introuvable' });
  }
  livre.titre = req.body.titre;
  livre.auteur = req.body.auteur;
  livre.disponible = req.body.disponible;
  res.json(livre);
});

// DELETE /livres/:id — supprimer un livre
router.delete('/:id', (req, res) => {
  const index = db.livres.findIndex(l => l.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ erreur: 'Livre introuvable' });
  }
  db.livres.splice(index, 1);
  res.status(204).send();
});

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

Et avec curl :

```bash
curl http://localhost:3000/livres
curl http://localhost:3000/livres/1
curl http://localhost:3000/livres/999
```

Le dernier appel doit renvoyer `404` avec `{"erreur":"Livre introuvable"}`.

Pour POST, PUT et DELETE, le navigateur ne suffit pas : utiliser Postman ou Thunder Client dans VS Code.

## Erreurs fréquentes

- `Cannot find module 'express'` : `npm install express` n'a pas été fait, ou pas dans le bon dossier.
- `EADDRINUSE :::3000` : le port est déjà pris. Fermer l'ancien terminal, ou changer `PORT`.
- `req.body` vide : la ligne `app.use(express.json())` a été oubliée.
- Données perdues après redémarrage : normal, elles sont en mémoire. La persistance MongoDB arrive à l'étape 6.

## À retenir

- Une API REST : une ressource (`/livres`), une méthode HTTP par action (GET, POST, PUT, DELETE).
- `express.json()` est obligatoire pour lire le JSON envoyé en POST et PUT.
- Le code de statut fait partie de la réponse : 200 OK, 201 créé, 404 introuvable, 204 supprimé sans contenu.
