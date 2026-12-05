// data/comptes.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les comptes sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// require : on importe bcryptjs, pour chiffrer le mot de passe du compte de départ.
// hashSync : la version synchrone de hash, utilisable directement ici.
const bcrypt = require('bcryptjs');

// Un compte :
// - nom, email : l'identité de l'utilisateur.
// - motDePasse : le mot de passe CHIFFRÉ, jamais en clair.
// - role : 'admin', 'bibliothécaire' ou 'adherent' (par défaut 'adherent').

// db : un seul objet qui contient tout.
// comptes : le tableau des comptes. prochainId : le prochain id à donner.
const db = {
  comptes: [
    // Compte de départ, pour tester tout de suite (à supprimer ou changer en production) :
    // email admin@bibliotheque.ma, mot de passe admin123, rôle admin.
    { id: 1, nom: 'Admin', email: 'admin@bibliotheque.ma', motDePasse: bcrypt.hashSync('admin123', 10), role: 'admin' }
  ],
  prochainId: 2
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/auth.js le récupère avec require('../data/comptes').
module.exports = db;
