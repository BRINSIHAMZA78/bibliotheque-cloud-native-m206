// routes/emprunts.js — les routes de l'API emprunts.
// Chaque route = une méthode HTTP + une URL + une action.

// require : on importe Express.
const express = require('express');
// Router : un mini-serveur qui regroupe les routes des emprunts.
// server.js le monte sous /emprunts.
const router = express.Router();
// On importe les données partagées (le tableau des emprunts).
const db = require('../data/emprunts');

// Adresse des services qu'on appelle en HTTP.
// Un service ne lit jamais les données d'un autre : il l'appelle.
const LIVRES_URL = 'http://localhost:4000';
const ADHERENTS_URL = 'http://localhost:4003';

// Fonction utilitaire : la date du jour au format "2026-12-05".
// toISOString() donne "2026-12-05T08:30:00.000Z", slice(0, 10) garde les 10 premiers caractères.
function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

// Fonction utilitaire : une date dans 14 jours, au format "2026-12-19".
// C'est la durée d'un emprunt : 14 jours.
function dans14Jours() {
  const date = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

// GET /emprunts — lister tous les emprunts.
// On peut filtrer avec req.query : /emprunts?rendu=false ne montre que les emprunts en cours.
// 200 (OK) : la réponse contient le tableau, en JSON.
router.get('/', (req, res) => {
  // req.query : les paramètres après le "?" dans l'URL (?rendu=false).
  // Ils arrivent toujours en chaînes de caractères ("false", pas false).
  const resultat = db.emprunts.filter((e) => {
    // ?rendu=false : on ne garde que les emprunts en cours (pas encore rendus).
    if (req.query.rendu !== undefined) {
      const voulu = req.query.rendu === 'true';
      if (e.rendu !== voulu) return false;
    }
    return true;
  });
  res.json(resultat);
});

// GET /emprunts/:id — afficher un seul emprunt.
// :id est un paramètre de l'URL : /emprunts/2 donne id = "2".
router.get('/:id', (req, res) => {
  // parseInt : l'id dans l'URL est une chaîne ("2"), on le transforme en nombre (2).
  // find : cherche le premier emprunt dont l'id correspond. Il renvoie undefined si aucun ne correspond.
  const emprunt = db.emprunts.find(e => e.id === parseInt(req.params.id));
  // Si l'emprunt n'existe pas : 404 (Not Found), avec un message d'erreur en JSON.
  if (!emprunt) {
    return res.status(404).json({ erreur: 'Emprunt introuvable' });
  }
  res.json(emprunt);
});

// POST /emprunts — créer un emprunt.
// Le client envoie { livreId, adherentId } et, s'il veut, { dateRetour }.
// async : la route attend les réponses des autres services (await + fetch).
router.post('/', async (req, res) => {
  try {
    // On récupère les deux id envoyés par le client dans le JSON.
    const { livreId, adherentId } = req.body;

    // 1. Vérifier que l'adhérent existe (appel HTTP vers adhérents-service, port 4003).
    // await : on attend la réponse avant de continuer.
    const reponseAdherent = await fetch(`${ADHERENTS_URL}/adherents/${adherentId}`);
    // reponse.ok est faux quand le service répond 404 : l'adhérent n'existe pas.
    if (!reponseAdherent.ok) {
      // 404 (Not Found) : l'adhérent demandé n'existe pas.
      return res.status(404).json({ erreur: 'Adhérent introuvable' });
    }

    // 2. Vérifier que le livre existe et est disponible (appel HTTP vers livres-service, port 4000).
    const reponseLivre = await fetch(`${LIVRES_URL}/livres/${livreId}`);
    if (!reponseLivre.ok) {
      return res.status(404).json({ erreur: 'Livre introuvable' });
    }
    // .json() : on transforme la réponse HTTP en objet JavaScript.
    const livre = await reponseLivre.json();
    if (!livre.disponible) {
      // 400 (Bad Request) : le livre existe, mais il est déjà emprunté.
      return res.status(400).json({ erreur: 'Livre indisponible' });
    }

    // 3. Créer l'emprunt.
    // dateRetour : la date limite envoyée par le client, ou dans 14 jours par défaut.
    const nouvelEmprunt = {
      id: db.prochainId++,
      livreId,
      adherentId,
      dateEmprunt: aujourdhui(),
      dateRetour: req.body.dateRetour || dans14Jours(),
      rendu: false,
      dateRetourEffectif: null
    };
    // push : on ajoute le nouvel emprunt à la fin du tableau.
    db.emprunts.push(nouvelEmprunt);

    // 4. Marquer le livre comme indisponible (appel HTTP vers livres-service).
    // PUT : on remplace le livre par la même version, avec disponible = false.
    await fetch(`${LIVRES_URL}/livres/${livreId}`, {
      method: 'PUT',
      // Content-Type: application/json : on dit au service distant qu'on envoie du JSON.
      // Sans ce header, son req.body reste vide.
      headers: { 'Content-Type': 'application/json' },
      // ...livre : on recopie tous les champs du livre, puis on change disponible.
      // JSON.stringify : on transforme l'objet JavaScript en texte JSON.
      body: JSON.stringify({ ...livre, disponible: false })
    });

    // 201 (Created) : l'emprunt vient d'être créé. On renvoie l'emprunt créé.
    res.status(201).json(nouvelEmprunt);
  } catch (err) {
    // fetch a échoué : un des services appelés ne répond pas (arrêté, mauvais port).
    // 503 (Service Unavailable) : le problème vient d'un autre service, pas de la requête.
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});

// PUT /emprunts/:id — remplacer un emprunt.
// On écrase les champs avec les nouvelles valeurs reçues dans req.body.
// Pour rendre un livre, on n'utilise pas cette route : on utilise PUT /emprunts/:id/retour.
router.put('/:id', (req, res) => {
  const emprunt = db.emprunts.find(e => e.id === parseInt(req.params.id));
  if (!emprunt) {
    return res.status(404).json({ erreur: 'Emprunt introuvable' });
  }
  emprunt.livreId = req.body.livreId;
  emprunt.adherentId = req.body.adherentId;
  emprunt.dateEmprunt = req.body.dateEmprunt;
  emprunt.dateRetour = req.body.dateRetour;
  emprunt.rendu = req.body.rendu;
  emprunt.dateRetourEffectif = req.body.dateRetourEffectif;
  // 200 (OK) : on renvoie l'emprunt modifié.
  res.json(emprunt);
});

// PUT /emprunts/:id/retour — rendre un livre.
// On marque l'emprunt comme rendu, et on remet le livre disponible (appel HTTP vers livres-service).
router.put('/:id/retour', async (req, res) => {
  try {
    const emprunt = db.emprunts.find(e => e.id === parseInt(req.params.id));
    if (!emprunt) {
      return res.status(404).json({ erreur: 'Emprunt introuvable' });
    }
    // Un livre déjà rendu ne peut pas être rendu deux fois.
    if (emprunt.rendu) {
      return res.status(400).json({ erreur: 'Livre déjà rendu' });
    }
    // On marque l'emprunt comme rendu, avec la vraie date de retour (aujourd'hui).
    emprunt.rendu = true;
    emprunt.dateRetourEffectif = aujourdhui();

    // On remet le livre disponible (appel HTTP vers livres-service).
    // On récupère d'abord le livre, pour garder ses champs (titre, auteur).
    const reponseLivre = await fetch(`${LIVRES_URL}/livres/${emprunt.livreId}`);
    if (reponseLivre.ok) {
      const livre = await reponseLivre.json();
      await fetch(`${LIVRES_URL}/livres/${emprunt.livreId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...livre, disponible: true })
      });
    }

    // 200 (OK) : on renvoie l'emprunt rendu.
    res.json(emprunt);
  } catch (err) {
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});

// DELETE /emprunts/:id — supprimer un emprunt.
router.delete('/:id', async (req, res) => {
  // findIndex : comme find, mais il renvoie la position de l'emprunt dans le tableau (-1 si absent).
  const index = db.emprunts.findIndex(e => e.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ erreur: 'Emprunt introuvable' });
  }
  const emprunt = db.emprunts[index];
  // Si l'emprunt n'était pas rendu, on libère le livre avant de supprimer l'emprunt.
  // Si livres-service ne répond pas, on supprime quand même l'emprunt (le livre restera indisponible).
  if (!emprunt.rendu) {
    try {
      const reponseLivre = await fetch(`${LIVRES_URL}/livres/${emprunt.livreId}`);
      if (reponseLivre.ok) {
        const livre = await reponseLivre.json();
        await fetch(`${LIVRES_URL}/livres/${emprunt.livreId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...livre, disponible: true })
        });
      }
    } catch (err) {
      console.error(err.message);
    }
  }
  // splice : on retire 1 élément du tableau, à la position trouvée.
  db.emprunts.splice(index, 1);
  // 204 (No Content) : supprimé, rien à renvoyer. On envoie une réponse vide.
  res.status(204).send();
});

// module.exports : on partage le router avec server.js.
module.exports = router;
