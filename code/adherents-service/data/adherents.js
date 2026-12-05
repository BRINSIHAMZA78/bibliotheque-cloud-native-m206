// data/adherents.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les adhérents sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Un adhérent :
// - nom, email : l'identité de l'adhérent.
// - abonnement : 'mensuel' ou 'annuel' (l'abonnement payant de la bibliothèque).
// - dateInscription : la date d'inscription, remplie automatiquement à la création.

// db : un seul objet qui contient tout.
// adherents : le tableau des adhérents. prochainId : le prochain id à donner.
const db = {
  adherents: [
    { id: 1, nom: 'Salma Bennani', email: 'salma@example.com', abonnement: 'annuel', dateInscription: '2026-11-14' },
    { id: 2, nom: 'Youssef El Fassi', email: 'youssef@example.com', abonnement: 'mensuel', dateInscription: '2026-11-20' }
  ],
  prochainId: 3
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/adherents.js le récupère avec require('../data/adherents').
module.exports = db;
