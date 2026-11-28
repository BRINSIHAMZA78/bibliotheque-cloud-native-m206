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
