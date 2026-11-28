// Données en mémoire : elles repartent à zéro à chaque redémarrage.
// La base MongoDB viendra après le découpage.
const db = {
  livres: [
    { id: 1, titre: 'Le Petit Prince', auteur: 'Antoine de Saint-Exupéry', disponible: true },
    { id: 2, titre: "L'Étranger", auteur: 'Albert Camus', disponible: false },
    { id: 3, titre: '1984', auteur: 'George Orwell', disponible: true }
  ],
  prochainId: 4
};

module.exports = db;
