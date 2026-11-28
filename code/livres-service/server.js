const express = require('express');
const app = express();
const PORT = 4000;

// Pour lire le JSON envoyé en POST / PUT (sans cette ligne, req.body est vide)
app.use(express.json());

const livresRoutes = require('./routes/livres');
app.use('/livres', livresRoutes);

// Route de test : prouve que le serveur répond
app.get('/', (req, res) => {
  res.send('API OK');
});

app.listen(PORT, () => {
  console.log(`Serveur démarré : http://localhost:${PORT}`);
});
