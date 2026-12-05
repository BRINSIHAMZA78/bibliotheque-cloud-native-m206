// data/rappels.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les rappels envoyés sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Un rappel :
// - empruntId : l'emprunt concerné (l'emprunt est dans emprunts-service, on ne garde que son id).
// - message : le texte du rappel.
// - dateEnvoi : la date d'envoi du rappel.
// - envoye : true, le rappel a été envoyé.

// db : un seul objet qui contient tout.
// rappels : le tableau des rappels envoyés. prochainId : le prochain id à donner.
const db = {
  rappels: [],
  prochainId: 1
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/notifications.js le récupère avec require('../data/rappels').
module.exports = db;
