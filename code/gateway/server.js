// server.js — la gateway, point d'entrée unique de l'application (port 3000).
// Le client ne parle qu'à la gateway : c'est elle qui route chaque appel vers le bon service,
// puis renvoie la réponse au client. Elle ne fait pas de métier : elle route, elle ne décide rien.

// require : on importe la librairie Express, installée avec npm.
const express = require('express');
// app : notre application Express (le serveur).
const app = express();
// PORT : le port d'écoute de la gateway.
const PORT = 3000;

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());
// IHM : fichiers statiques (HTML/CSS/JS) servis par la gateway sur /app
app.use('/app', express.static(__dirname + '/public'));

// ---------------------------------------------------------------------------
// Middleware personnalisé : le journal.
// Il affiche chaque appel dans le terminal, puis passe au suivant avec next().
// next() veut dire : "c'est bon, passe à la suite (la route)".
// ---------------------------------------------------------------------------
function journal(req, res, next) {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
}
app.use(journal);

// Table de routage : chemin -> adresse du service.
// Pour ajouter un service, on ajoute une ligne ici.
const routes = {
  '/livres': 'http://localhost:4000',
  '/emprunts': 'http://localhost:4001',
  '/auth': 'http://localhost:4002',
  '/adherents': 'http://localhost:4003',
  '/paiement': 'http://localhost:4004',
  '/notifications': 'http://localhost:4005'
};

// ---------------------------------------------------------------------------
// Middleware de protection : il vérifie le token JWT avant de faire suivre l'appel.
// Il est créé par chemin : proteger('/livres') ne protège que les appels /livres.
// ---------------------------------------------------------------------------
// Règles :
// - /auth est public : on ne peut pas demander un token pour s'inscrire ou se connecter.
// - GET /livres et GET /livres/:id sont publics : le catalogue est visible par tout le monde.
// - Tout le reste exige un token valide, vérifié par auth-service (GET /auth/verifier).
function proteger(chemin) {
  return async (req, res, next) => {
    // 1. Les routes publiques passent sans token.
    if (chemin === '/auth') {
      return next();
    }
    if (chemin === '/livres' && req.method === 'GET') {
      return next();
    }
    // 2. Les autres routes exigent un token dans le header Authorization.
    // Le token arrive sous la forme "Bearer <token>".
    const token = req.headers.authorization;
    if (!token) {
      // 401 (Unauthorized) : on ne sait pas qui tu es, pas de token.
      return res.status(401).json({ erreur: 'Token manquant' });
    }
    try {
      // 3. On demande à auth-service de vérifier le token (appel HTTP, port 4002).
      // On fait suivre le header Authorization tel quel.
      const reponse = await fetch('http://localhost:4002/auth/verifier', {
        headers: { Authorization: token }
      });
      // reponse.ok est faux quand auth-service répond 401 : le token est invalide ou expiré.
      if (!reponse.ok) {
        return res.status(401).json({ erreur: 'Token invalide' });
      }
      // Le token est valide : on passe à la suite (le routage vers le service).
      next();
    } catch (err) {
      // fetch a échoué : auth-service ne répond pas (arrêté, mauvais port).
      console.error(err.message);
      res.status(503).json({ erreur: 'Service auth indisponible' });
    }
  };
}

// Pour chaque chemin, on fait suivre l'appel au bon service.
// Object.entries : on parcourt la table, une ligne à la fois.
for (const [chemin, adresse] of Object.entries(routes)) {
  // proteger(chemin) s'exécute avant le routage : il vérifie le token, ou laisse passer.
  app.use(chemin, proteger(chemin), async (req, res) => {
    try {
      // req.originalUrl : l'URL complète demandée par le client (par exemple /livres/2).
      const url = adresse + req.originalUrl;
      // On fait suivre le token JWT s'il y en a un :
      // sans lui, les routes protégées derrière la gateway refuseraient l'appel avec 401.
      const headers = { 'Content-Type': 'application/json' };
      if (req.headers.authorization) {
        headers.Authorization = req.headers.authorization;
      }
      const reponse = await fetch(url, {
        // On garde la même méthode que le client (GET, POST, PUT, DELETE).
        method: req.method,
        headers,
        // GET et DELETE n'ont pas de corps à envoyer : body reste undefined.
        // Pour POST et PUT, on fait suivre le JSON reçu.
        body: ['GET', 'DELETE'].includes(req.method) ? undefined : JSON.stringify(req.body)
      });
      // 204 (No Content) : le service n'a rien renvoyé (par exemple après un DELETE).
      // Il n'y a pas de JSON à lire : on renvoie juste le code, sans appeler .json().
      // .json() sur un corps vide planterait : c'est l'erreur à ne jamais faire.
      if (reponse.status === 204) {
        return res.status(204).send();
      }
      // text() : on lit la réponse en texte d'abord.
      // Si le texte est vide, on renvoie juste le code. Sinon, on le transforme en JSON.
      const texte = await reponse.text();
      if (!texte) {
        return res.status(reponse.status).send();
      }
      const donnees = JSON.parse(texte);
      // On renvoie au client le même code de statut que le service.
      res.status(reponse.status).json(donnees);
    } catch (err) {
      // fetch a échoué : le service appelé ne répond pas (arrêté, mauvais port).
      // La gateway ne plante pas : elle renvoie 503.
      console.error(err.message);
      res.status(503).json({ erreur: 'Service indisponible' });
    }
  });
}

// Route de test : prouve que la gateway répond.
app.get('/', (req, res) => {
  res.json({ message: 'Gateway OK', services: routes });
});

// 404 : aucune route n'a répondu (URL inconnue).
app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});

// Middleware d'erreur : il reçoit les erreurs (4 arguments : err, req, res, next).
app.use((err, req, res, next) => {
  console.error(err.message);
  const statut = err.status || 500;
  const message = statut === 400 ? 'JSON invalide' : 'Erreur serveur';
  res.status(statut).json({ erreur: message });
});

// On démarre la gateway : elle écoute les appels sur le port 3000.
app.listen(PORT, () => {
  console.log(`Gateway démarrée : http://localhost:${PORT}`);
});
