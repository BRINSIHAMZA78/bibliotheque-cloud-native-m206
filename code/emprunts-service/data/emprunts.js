// data/emprunts.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les emprunts sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Un emprunt :
// - livreId, adherentId : seulement des id, pas les objets complets.
//   Les livres sont dans livres-service, les adhérents dans adhérents-service.
// - dateEmprunt : le jour de l'emprunt. dateRetour : la date limite de retour.
// - rendu : false tant que le livre n'est pas rendu.
// - dateRetourEffectif : la vraie date de retour (null tant que le livre n'est pas rendu).
//   Elle sert à calculer l'amende si le livre est rendu en retard.

// db : un seul objet qui contient tout.
// emprunts : le tableau des emprunts. prochainId : le prochain id à donner.
const db = {
  emprunts: [
    { id: 1, livreId: 2, adherentId: 1, dateEmprunt: '2026-11-14', dateRetour: '2026-11-28', rendu: false, dateRetourEffectif: null },
    { id: 2, livreId: 1, adherentId: 2, dateEmprunt: '2026-11-20', dateRetour: '2026-12-04', rendu: true, dateRetourEffectif: '2026-12-02' }
  ],
  prochainId: 3
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/emprunts.js le récupère avec require('../data/emprunts').
module.exports = db;
