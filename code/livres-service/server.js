// server.js — point d'entrée de livres-service.
// Microservice autonome, port 4000 : il gère seulement les livres.
// Il crée le serveur Express, branche les routes des livres,
// et démarre l'écoute sur le port 4000.

// require : on importe la librairie Express, installée avec npm.
const express = require('express');
// app : notre application Express (le serveur).
const app = express();
// PORT : le port d'écoute du service.
const PORT = 4000;

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

// On importe les routes des livres, définies dans routes/livres.js.
const livresRoutes = require('./routes/livres');
// Toutes les routes du fichier sont montées sous /livres.
// Exemple : la route '/' du fichier devient '/livres'.
app.use('/livres', livresRoutes);

// Route de test : prouve que le serveur répond.
app.get('/', (req, res) => {
  res.send('API OK');
});

// On démarre le serveur : il écoute les appels sur le port 4000.
app.listen(PORT, () => {
  console.log(`Serveur démarré : http://localhost:${PORT}`);
});
