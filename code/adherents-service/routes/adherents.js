// routes/adherents.js — les 5 routes de l'API adhérents.
// Chaque route = une méthode HTTP + une URL + une action.

// require : on importe Express.
const express = require('express');
// Router : un mini-serveur qui regroupe les routes des adhérents.
// server.js le monte sous /adherents.
const router = express.Router();
// On importe les données partagées (le tableau des adhérents).
const db = require('../data/adherents');

// Fonction utilitaire : la date du jour au format "2026-12-05".
// toISOString() donne "2026-12-05T08:30:00.000Z", slice(0, 10) garde les 10 premiers caractères.
function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

// GET /adherents — lister tous les adhérents.
// On peut filtrer avec req.query : /adherents?abonnement=annuel ne montre que les abonnements annuels.
// 200 (OK) : la réponse contient le tableau complet, en JSON.
router.get('/', (req, res) => {
  // req.query : les paramètres après le "?" dans l'URL (?abonnement=annuel).
  const resultat = db.adherents.filter((a) => {
    // ?abonnement=annuel : on ne garde que les abonnements annuels.
    if (req.query.abonnement !== undefined) {
      if (a.abonnement !== req.query.abonnement) return false;
    }
    return true;
  });
  res.json(resultat);
});

// GET /adherents/:id — afficher un seul adhérent.
// :id est un paramètre de l'URL : /adherents/2 donne id = "2".
router.get('/:id', (req, res) => {
  // parseInt : l'id dans l'URL est une chaîne ("2"), on le transforme en nombre (2).
  // find : cherche le premier adhérent dont l'id correspond. Il renvoie undefined si aucun ne correspond.
  const adherent = db.adherents.find(a => a.id === parseInt(req.params.id));
  // Si l'adhérent n'existe pas : 404 (Not Found), avec un message d'erreur en JSON.
  if (!adherent) {
    return res.status(404).json({ erreur: 'Adhérent introuvable' });
  }
  res.json(adherent);
});

// POST /adherents — inscrire un adhérent.
// Les données du nouvel adhérent arrivent dans req.body (le JSON envoyé par le client).
router.post('/', (req, res) => {
  // prochainId++ : on donne l'id libre, puis on l'augmente de 1 pour le prochain adhérent.
  // abonnement || 'mensuel' : si aucun abonnement n'est envoyé, on donne 'mensuel' par défaut.
  // dateInscription : la date du jour, remplie automatiquement.
  const nouvelAdherent = {
    id: db.prochainId++,
    nom: req.body.nom,
    email: req.body.email,
    abonnement: req.body.abonnement || 'mensuel',
    dateInscription: aujourdhui()
  };
  // push : on ajoute le nouvel adhérent à la fin du tableau.
  db.adherents.push(nouvelAdherent);
  // 201 (Created) : la ressource vient d'être créée. On renvoie l'adhérent créé.
  res.status(201).json(nouvelAdherent);
});

// PUT /adherents/:id — remplacer un adhérent.
// On écrase les champs avec les nouvelles valeurs reçues dans req.body.
router.put('/:id', (req, res) => {
  const adherent = db.adherents.find(a => a.id === parseInt(req.params.id));
  if (!adherent) {
    return res.status(404).json({ erreur: 'Adhérent introuvable' });
  }
  adherent.nom = req.body.nom;
  adherent.email = req.body.email;
  adherent.abonnement = req.body.abonnement;
  adherent.dateInscription = req.body.dateInscription;
  // 200 (OK) : on renvoie l'adhérent modifié.
  res.json(adherent);
});

// DELETE /adherents/:id — supprimer un adhérent.
router.delete('/:id', (req, res) => {
  // findIndex : comme find, mais il renvoie la position de l'adhérent dans le tableau (-1 si absent).
  const index = db.adherents.findIndex(a => a.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ erreur: 'Adhérent introuvable' });
  }
  // splice : on retire 1 élément du tableau, à la position trouvée.
  db.adherents.splice(index, 1);
  // 204 (No Content) : supprimé, rien à renvoyer. On envoie une réponse vide.
  res.status(204).send();
});

// module.exports : on partage le router avec server.js.
module.exports = router;
