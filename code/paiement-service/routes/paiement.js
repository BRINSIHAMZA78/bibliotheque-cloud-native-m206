// routes/paiement.js — les routes de l'API paiement.
// Amendes de retard (5 MAD par jour) et paiements de ces amendes.

// require : on importe Express.
const express = require('express');
// Router : un mini-serveur qui regroupe les routes du paiement.
// server.js le monte sous /paiement.
const router = express.Router();
// On importe les données partagées (les tableaux des amendes et des paiements).
const db = require('../data/paiement');

// Adresse du service qu'on appelle en HTTP.
// Un service ne lit jamais les données d'un autre : il l'appelle.
const EMPRUNTS_URL = 'http://localhost:4001';

// Le tarif de l'amende : 5 dirhams (MAD) par jour de retard.
const TARIF_PAR_JOUR = 5;

// Fonction utilitaire : la date du jour au format "2026-12-05".
// toISOString() donne "2026-12-05T08:30:00.000Z", slice(0, 10) garde les 10 premiers caractères.
function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

// Fonction utilitaire : le nombre de jours entre deux dates "2026-11-28" et "2026-12-05".
// On compare les dates à minuit (setHours(0, 0, 0, 0)) pour compter des jours entiers.
function joursEntre(dateDebut, dateFin) {
  const debut = new Date(dateDebut);
  debut.setHours(0, 0, 0, 0);
  const fin = new Date(dateFin);
  fin.setHours(0, 0, 0, 0);
  // Math.round : on arrondit, pour éviter les erreurs de calcul sur les heures.
  return Math.round((fin - debut) / (24 * 60 * 60 * 1000));
}

// GET /paiement/amendes — lister toutes les amendes.
// 200 (OK) : la réponse contient le tableau complet, en JSON.
router.get('/amendes', (req, res) => {
  res.json(db.amendes);
});

// GET /paiement/amendes/:id — afficher une seule amende.
router.get('/amendes/:id', (req, res) => {
  // parseInt : l'id dans l'URL est une chaîne ("1"), on le transforme en nombre (1).
  const amende = db.amendes.find(a => a.id === parseInt(req.params.id));
  if (!amende) {
    return res.status(404).json({ erreur: 'Amende introuvable' });
  }
  res.json(amende);
});

// POST /paiement/amendes — calculer et créer l'amende d'un emprunt.
// Le client envoie { empruntId }.
// async : la route attend la réponse d'emprunts-service (await + fetch).
router.post('/amendes', async (req, res) => {
  try {
    const { empruntId } = req.body;

    // 1. Récupérer l'emprunt (appel HTTP vers emprunts-service, port 4001).
    const reponse = await fetch(`${EMPRUNTS_URL}/emprunts/${empruntId}`);
    // reponse.ok est faux quand le service répond 404 : l'emprunt n'existe pas.
    if (!reponse.ok) {
      return res.status(404).json({ erreur: 'Emprunt introuvable' });
    }
    // .json() : on transforme la réponse HTTP en objet JavaScript.
    const emprunt = await reponse.json();

    // 2. Refuser de créer deux fois une amende pour le même emprunt.
    const dejaCreee = db.amendes.find(a => a.empruntId === emprunt.id && !a.payee);
    if (dejaCreee) {
      return res.status(400).json({ erreur: 'Amende déjà créée pour cet emprunt' });
    }

    // 3. Calculer les jours de retard.
    // Si le livre est rendu, on compare la vraie date de retour avec la date limite.
    // Sinon, on compare aujourd'hui avec la date limite.
    const dateReference = emprunt.rendu ? emprunt.dateRetourEffectif : aujourdhui();
    // Math.max(0, ...) : si le livre n'est pas en retard, le nombre de jours est 0, jamais négatif.
    const joursRetard = Math.max(0, joursEntre(emprunt.dateRetour, dateReference));
    // Le montant : 5 MAD par jour de retard.
    const montant = joursRetard * TARIF_PAR_JOUR;

    // 4. Créer l'amende.
    const nouvelleAmende = {
      id: db.prochainAmendeId++,
      empruntId: emprunt.id,
      adherentId: emprunt.adherentId,
      joursRetard,
      montant,
      payee: false,
      dateCreation: aujourdhui()
    };
    db.amendes.push(nouvelleAmende);

    // 201 (Created) : l'amende vient d'être créée. On la renvoie.
    res.status(201).json(nouvelleAmende);
  } catch (err) {
    // fetch a échoué : emprunts-service ne répond pas (arrêté, mauvais port).
    // 503 (Service Unavailable) : le problème vient d'un autre service, pas de la requête.
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});

// GET /paiement/paiements — lister tous les paiements.
router.get('/paiements', (req, res) => {
  res.json(db.paiements);
});

// GET /paiement/paiements/:id — afficher un seul paiement.
router.get('/paiements/:id', (req, res) => {
  const paiement = db.paiements.find(p => p.id === parseInt(req.params.id));
  if (!paiement) {
    return res.status(404).json({ erreur: 'Paiement introuvable' });
  }
  res.json(paiement);
});

// POST /paiement/paiements — payer une amende.
// Le client envoie { amendeId } et, s'il veut, { montant } (par défaut, le montant de l'amende).
router.post('/paiements', (req, res) => {
  const { amendeId, montant } = req.body;
  // find : on cherche l'amende à payer.
  const amende = db.amendes.find(a => a.id === parseInt(amendeId));
  if (!amende) {
    return res.status(404).json({ erreur: 'Amende introuvable' });
  }
  // Une amende déjà payée ne peut pas être payée deux fois.
  if (amende.payee) {
    return res.status(400).json({ erreur: 'Amende déjà payée' });
  }
  // On crée le paiement. montant || amende.montant : si aucun montant n'est envoyé, on paie l'amende entière.
  const nouveauPaiement = {
    id: db.prochainPaiementId++,
    amendeId: amende.id,
    montant: montant || amende.montant,
    datePaiement: aujourdhui()
  };
  db.paiements.push(nouveauPaiement);
  // On marque l'amende comme payée.
  amende.payee = true;
  // 201 (Created) : le paiement vient d'être créé. On le renvoie.
  res.status(201).json(nouveauPaiement);
});

// module.exports : on partage le router avec server.js.
module.exports = router;
