// routes/livres.js — les 6 routes de l'API livres.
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

// PATCH /livres/:id — modifier un livre en partie.
// Contrairement à PUT qui remplace tout l'objet, PATCH ne change que les champs envoyés.
// Exemple : PATCH /livres/2 avec { "disponible": true } ne touche ni au titre ni à l'auteur.
// On ne met à jour un champ que s'il est présent dans req.body (!== undefined).
router.patch('/:id', (req, res) => {
  const livre = db.livres.find(l => l.id === parseInt(req.params.id));
  if (!livre) {
    return res.status(404).json({ erreur: 'Livre introuvable' });
  }
  if (req.body.titre !== undefined) {
    livre.titre = req.body.titre;
  }
  if (req.body.auteur !== undefined) {
    livre.auteur = req.body.auteur;
  }
  if (req.body.disponible !== undefined) {
    livre.disponible = req.body.disponible;
  }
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
