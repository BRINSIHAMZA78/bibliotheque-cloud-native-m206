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
// La base MongoDB viendra après le découpage (étape 6).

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
// 200 (OK) : la réponse contient le tableau complet, en JSON.
router.get('/', (req, res) => {
  res.json(db.livres);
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
