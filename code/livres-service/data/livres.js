// data/livres.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les livres sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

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
