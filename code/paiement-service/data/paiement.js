// data/paiement.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les amendes et les paiements sont dans des tableaux.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Une amende :
// - empruntId : l'emprunt concerné (l'emprunt est dans emprunts-service, on ne garde que son id).
// - adherentId : l'adhérent qui doit payer.
// - joursRetard : le nombre de jours de retard.
// - montant : l'amende en dirhams (MAD) : 5 MAD par jour de retard.
// - payee : false tant que l'amende n'est pas payée.
// - dateCreation : la date de création de l'amende.

// Un paiement :
// - amendeId : l'amende payée.
// - montant : le montant payé, en dirhams (MAD).
// - datePaiement : la date du paiement.

// db : un seul objet qui contient tout.
const db = {
  amendes: [],
  paiements: [],
  prochainAmendeId: 1,
  prochainPaiementId: 1
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/paiement.js le récupère avec require('../data/paiement').
module.exports = db;
