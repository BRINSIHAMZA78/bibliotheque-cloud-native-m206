// Exemple JWT minimal avec Express — un seul fichier.
// Pour lancer :  node exemple-jwt-express.js
// Pour tester :  voir les commandes curl en bas du fichier.

const express = require('express');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json()); // pour lire le JSON envoyé dans le body

// SECRET : la clé qui signe les tokens. Seul le serveur la connaît.
const SECRET = 'secret-exemple';

// Nos utilisateurs (en mémoire, comme dans le cours).
const UTILISATEURS = [
  { id: 1, email: 'admin@bibliotheque.ma', motDePasse: 'admin123', role: 'admin' },
];

// 1. CONNEXION : on vérifie l'email + le mot de passe, puis on DONNE le token.
app.post('/connexion', (req, res) => {
  // req.body : les données envoyées par le client, en JSON.
  // On lit directement req.body.email et req.body.motDePasse, comme dans le cours.
  const utilisateur = UTILISATEURS.find(
    (u) => u.email === req.body.email && u.motDePasse === req.body.motDePasse
  );
  if (!utilisateur) {
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  // jwt.sign : on crée le token. Il contient id, email, role, et expire dans 1 heure.
  const token = jwt.sign(
    { id: utilisateur.id, email: utilisateur.email, role: utilisateur.role },
    SECRET,
    { expiresIn: '1h' }
  );
  res.json({ token });
});

// 2. LE GARDIEN (middleware) : il vérifie le token avant de laisser passer.
// C'est le même code que dans auth-service (routes/auth.js).
function verifierToken(req, res, next) {
  const header = req.headers.authorization; // "Bearer <token>"
  // Pas de header, ou pas le mot "Bearer " devant le token : on refuse.
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Pas de token : connecte-toi d’abord' });
  }
  // split(' ')[1] : on coupe "Bearer <token>" au niveau de l'espace, on garde le token.
  const token = header.split(' ')[1];
  try {
    // jwt.verify : on vérifie la signature du token avec le SECRET.
    req.utilisateur = jwt.verify(token, SECRET); // signature OK + pas expiré ?
    next(); // le token est bon : on laisse passer vers la route
  } catch (e) {
    return res.status(401).json({ erreur: 'Token invalide ou expiré' });
  }
}

// 3. ROUTE PUBLIQUE : pas besoin de token.
app.get('/public', (req, res) => {
  res.json({ message: 'Tout le monde peut voir cette page' });
});

// 4. ROUTE PROTÉGÉE : le gardien vérifie le token avant.
app.get('/profil', verifierToken, (req, res) => {
  res.json({ message: 'Bienvenue ' + req.utilisateur.email });
});

app.listen(3000, () => {
  console.log('Exemple JWT : http://localhost:3000');
});

/*
TESTS (dans un 2e terminal) :

# 1. Page publique : marche sans token
curl http://localhost:3000/public

# 2. Page protégée SANS token : refusée (401)
curl http://localhost:3000/profil

# 3. Mauvais mot de passe : refusé (401)
curl -X POST http://localhost:3000/connexion -H "Content-Type: application/json" -d '{"email":"admin@bibliotheque.ma","motDePasse":"faux"}'

# 4. Connexion : on reçoit le token (copie-le !)
curl -X POST http://localhost:3000/connexion -H "Content-Type: application/json" -d '{"email":"admin@bibliotheque.ma","motDePasse":"admin123"}'

# 5. Page protégée AVEC le token : acceptée (200)
curl http://localhost:3000/profil -H "Authorization: Bearer COLLE-LE-TOKEN-ICI"

# 6. Token modifié (change une lettre à la fin) : refusé (401)
curl http://localhost:3000/profil -H "Authorization: Bearer COLLE-LE-TOKEN-ICI + une lettre en plus"
*/
