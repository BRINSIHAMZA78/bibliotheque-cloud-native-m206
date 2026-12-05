// server.js — point d'entrée de paiement-service.
// Microservice autonome, port 4004 : il gère seulement les amendes et les paiements.
// Il crée le serveur Express, branche les routes du paiement,
// et démarre l'écoute sur le port 4004.

// require : on importe la librairie Express, installée avec npm.
const express = require('express');
// app : notre application Express (le serveur).
const app = express();
// PORT : le port d'écoute du service.
const PORT = 4004;

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

// On importe les routes du paiement, définies dans routes/paiement.js.
const paiementRoutes = require('./routes/paiement');
// Toutes les routes du fichier sont montées sous /paiement.
// Exemple : la route '/amendes' du fichier devient '/paiement/amendes'.
app.use('/paiement', paiementRoutes);

// Route de test : prouve que le serveur répond.
app.get('/', (req, res) => {
  res.send('API OK');
});

// 404 : aucune route n'a répondu (URL inconnue).
// Ce middleware est placé après toutes les routes : il ne s'exécute que si aucune route n'a correspondu.
app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});

// Middleware d'erreur : il reçoit les erreurs (4 arguments : err, req, res, next).
// Il s'exécute quand une route appelle next(err),
// ou quand express.json() reçoit du JSON invalide (400).
app.use((err, req, res, next) => {
  // console.error : on affiche l'erreur dans le terminal, pour déboguer.
  console.error(err.message);
  // err.status : le code de l'erreur (400 pour un JSON invalide), sinon 500.
  const statut = err.status || 500;
  const message = statut === 400 ? 'JSON invalide' : 'Erreur serveur';
  res.status(statut).json({ erreur: message });
});

// On démarre le serveur : il écoute les appels sur le port 4004.
app.listen(PORT, () => {
  console.log(`Serveur démarré : http://localhost:${PORT}`);
});
