// routes/notifications.js — les routes de l'API notifications.
// Rappels de retour : on liste les emprunts en retard, et on enregistre les rappels envoyés.

// require : on importe Express.
const express = require('express');
// Router : un mini-serveur qui regroupe les routes des notifications.
// server.js le monte sous /notifications.
const router = express.Router();
// On importe les données partagées (le tableau des rappels envoyés).
const db = require('../data/rappels');

// Adresse du service qu'on appelle en HTTP.
// Un service ne lit jamais les données d'un autre : il l'appelle.
const EMPRUNTS_URL = 'http://localhost:4001';

// Fonction utilitaire : la date du jour au format "2026-12-05".
// toISOString() donne "2026-12-05T08:30:00.000Z", slice(0, 10) garde les 10 premiers caractères.
function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

// GET /notifications/rappels — lister les emprunts en retard.
// On lit tous les emprunts (appel HTTP vers emprunts-service, port 4001),
// puis on garde ceux qui ne sont pas rendus et dont la date limite est dépassée.
// async : la route attend la réponse d'emprunts-service (await + fetch).
router.get('/rappels', async (req, res) => {
  try {
    // 1. Récupérer tous les emprunts.
    const reponse = await fetch(`${EMPRUNTS_URL}/emprunts`);
    if (!reponse.ok) {
      return res.status(503).json({ erreur: 'Service emprunts indisponible' });
    }
    // .json() : on transforme la réponse HTTP en objet JavaScript.
    const emprunts = await reponse.json();

    // 2. Garder les emprunts en retard : pas rendus, et date limite dépassée.
    // filter : on garde seulement les emprunts qui respectent la condition.
    const enRetard = emprunts.filter(e => !e.rendu && e.dateRetour < aujourdhui());

    // 3. Pour chaque emprunt en retard, on calcule le nombre de jours de retard.
    // map : on transforme chaque emprunt en un rappel (un nouvel objet).
    // Les dates sont au format "2026-11-28" : on peut les comparer comme des textes.
    const rappels = enRetard.map(e => {
      const joursRetard = Math.round((new Date(aujourdhui()) - new Date(e.dateRetour)) / (24 * 60 * 60 * 1000));
      return {
        empruntId: e.id,
        adherentId: e.adherentId,
        livreId: e.livreId,
        dateRetour: e.dateRetour,
        joursRetard
      };
    });

    // 200 (OK) : on renvoie la liste des emprunts en retard.
    res.json(rappels);
  } catch (err) {
    // fetch a échoué : emprunts-service ne répond pas (arrêté, mauvais port).
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});

// GET /notifications/rappels/envoyes — lister les rappels déjà envoyés.
router.get('/rappels/envoyes', (req, res) => {
  res.json(db.rappels);
});

// POST /notifications/rappels — envoyer (enregistrer) un rappel.
// Le client envoie { empruntId } et, s'il veut, { message }.
// Dans ce cours, "envoyer" veut dire : enregistrer le rappel et l'afficher dans le terminal.
// Un vrai envoi (email, SMS) viendra plus tard.
router.post('/rappels', (req, res) => {
  const { empruntId, message } = req.body;
  const nouveauRappel = {
    id: db.prochainId++,
    empruntId,
    // message || '...' : si aucun message n'est envoyé, on utilise le message par défaut.
    message: message || 'Rappel : pensez à rendre votre livre à la bibliothèque.',
    dateEnvoi: aujourdhui(),
    envoye: true
  };
  db.rappels.push(nouveauRappel);
  // console.log : on affiche le rappel dans le terminal, comme preuve qu'il est "envoyé".
  console.log(`Rappel envoyé pour l'emprunt ${nouveauRappel.empruntId} : ${nouveauRappel.message}`);
  // 201 (Created) : le rappel vient d'être créé. On le renvoie.
  res.status(201).json(nouveauRappel);
});

// module.exports : on partage le router avec server.js.
module.exports = router;
