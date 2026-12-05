// routes/auth.js — les routes de l'API d'authentification.
// Inscription, connexion, vérification du token, profil et liste des comptes.

// require : on importe les librairies.
// express : pour créer le Router.
// jsonwebtoken : pour créer (sign) et vérifier (verify) les tokens JWT.
// bcryptjs : pour chiffrer les mots de passe (hash) et les comparer (compare).
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
// Router : un mini-serveur qui regroupe les routes d'authentification.
// server.js le monte sous /auth.
const router = express.Router();
// On importe les données partagées (le tableau des comptes).
const db = require('../data/comptes');

// SECRET : la clé qui signe les tokens JWT.
// En développement, on met une valeur par défaut.
// En production, elle doit venir d'une variable d'environnement (étape 8) :
// process.env.JWT_SECRET — jamais en dur dans le code.
// Ici, || veut dire : "si la variable n'existe pas, utilise la valeur de secours".
const SECRET = process.env.JWT_SECRET || 'secret-dev-bibliotheque';

// ---------------------------------------------------------------------------
// Middlewares : des fonctions qui s'exécutent avant la route.
// next() veut dire : "c'est bon, passe à la suite (la route)".
// ---------------------------------------------------------------------------

// verifierToken : vérifie le token JWT. 401 si absent ou invalide.
// Le token arrive dans le header Authorization : "Bearer <token>".
function verifierToken(req, res, next) {
  const header = req.headers.authorization;
  // Pas de header, ou pas le mot "Bearer " devant le token : on refuse.
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Token manquant' });
  }
  // split(' ')[1] : on coupe "Bearer <token>" au niveau de l'espace, on garde le token.
  const token = header.split(' ')[1];
  try {
    // jwt.verify : on vérifie la signature du token avec le SECRET.
    // Si elle est bonne, on range l'utilisateur décodé dans req.utilisateur.
    req.utilisateur = jwt.verify(token, SECRET);
    next();
  } catch (err) {
    // Signature fausse, ou token expiré : on refuse.
    return res.status(401).json({ erreur: 'Token invalide' });
  }
}

// verifierRole : vérifie le rôle. 403 si le rôle ne suffit pas.
// ...rolesAutorises : la liste des rôles acceptés, par exemple ('admin', 'bibliothecaire').
// C'est une fonction qui renvoie un middleware : on l'appelle avec les rôles voulus.
function verifierRole(...rolesAutorises) {
  return (req, res, next) => {
    // includes : le rôle de l'utilisateur est-il dans la liste autorisée ?
    if (!rolesAutorises.includes(req.utilisateur.role)) {
      // 403 (Forbidden) : on sait qui tu es, mais tu n'as pas le droit.
      return res.status(403).json({ erreur: 'Accès interdit' });
    }
    next();
  };
}

// ---------------------------------------------------------------------------
// Routes publiques : inscription, connexion, vérification.
// ---------------------------------------------------------------------------

// POST /auth/inscription — créer un compte.
// Le client envoie { nom, email, motDePasse } et, s'il veut, { role }.
router.post('/inscription', async (req, res) => {
  const { nom, email, motDePasse, role } = req.body;
  // find : on cherche un compte avec cet email.
  const existant = db.comptes.find(c => c.email === email);
  if (existant) {
    // 400 (Bad Request) : l'email est déjà utilisé.
    return res.status(400).json({ erreur: 'Email déjà utilisé' });
  }
  // bcrypt.hash : on chiffre le mot de passe (10 = le niveau de chiffrement, le "coût").
  // Le mot de passe en clair n'est jamais stocké.
  const motDePasseChiffre = await bcrypt.hash(motDePasse, 10);
  const compte = {
    id: db.prochainId++,
    nom,
    email,
    motDePasse: motDePasseChiffre,
    // role || 'adherent' : si aucun rôle n'est envoyé, on donne 'adherent' par défaut.
    role: role || 'adherent'
  };
  // push : on ajoute le nouveau compte à la fin du tableau.
  db.comptes.push(compte);
  // 201 (Created). On renvoie le compte SANS le mot de passe, même chiffré.
  res.status(201).json({ id: compte.id, nom: compte.nom, email: compte.email, role: compte.role });
});

// POST /auth/connexion — se connecter, recevoir un token JWT.
// Le client envoie { email, motDePasse }.
router.post('/connexion', async (req, res) => {
  const { email, motDePasse } = req.body;
  // find : on cherche le compte avec cet email.
  const compte = db.comptes.find(c => c.email === email);
  if (!compte) {
    // 401 (Unauthorized) : on ne dit pas si c'est l'email ou le mot de passe qui est faux.
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  // bcrypt.compare : on compare le mot de passe envoyé avec le mot de passe chiffré.
  // compare re-chiffre le mot de passe envoyé (avec le même sel) et compare les deux résultats.
  const ok = await bcrypt.compare(motDePasse, compte.motDePasse);
  if (!ok) {
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  // jwt.sign : on crée le token. Il contient l'id, l'email et le rôle, et expire après 1 heure.
  // La signature est calculée avec le SECRET : personne ne peut modifier le token sans le SECRET.
  const token = jwt.sign(
    { id: compte.id, email: compte.email, role: compte.role },
    SECRET,
    { expiresIn: '1h' }
  );
  // 200 (OK) : on renvoie le token. Le client le gardera pour ses prochains appels.
  res.json({ token });
});

// GET /auth/verifier — vérifier un token.
// C'est la route que la gateway appelle pour protéger les routes.
// Le token arrive dans le header Authorization : "Bearer <token>".
router.get('/verifier', (req, res) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Token manquant' });
  }
  const token = header.split(' ')[1];
  try {
    // jwt.verify : on vérifie la signature et la date d'expiration.
    const utilisateur = jwt.verify(token, SECRET);
    // 200 (OK) : le token est valide. On renvoie l'utilisateur qu'il contient.
    res.json({ valide: true, utilisateur: { id: utilisateur.id, email: utilisateur.email, role: utilisateur.role } });
  } catch (err) {
    return res.status(401).json({ erreur: 'Token invalide' });
  }
});

// ---------------------------------------------------------------------------
// Routes protégées : il faut un token valide (verifierToken).
// ---------------------------------------------------------------------------

// GET /auth/moi — voir son propre profil (route protégée).
// verifierToken s'exécute avant la route : il remplit req.utilisateur, ou refuse avec 401.
router.get('/moi', verifierToken, (req, res) => {
  // find : on cherche le compte avec l'id contenu dans le token.
  const compte = db.comptes.find(c => c.id === req.utilisateur.id);
  if (!compte) {
    return res.status(404).json({ erreur: 'Compte introuvable' });
  }
  // On renvoie le profil SANS le mot de passe, même chiffré.
  res.json({ id: compte.id, nom: compte.nom, email: compte.email, role: compte.role });
});

// GET /auth/comptes — lister tous les comptes (route protégée, admin seulement).
// Les middlewares s'exécutent dans l'ordre, avant la route : d'abord le token, puis le rôle.
router.get('/comptes', verifierToken, verifierRole('admin'), (req, res) => {
  // map : on transforme chaque compte pour enlever le mot de passe chiffré.
  const comptes = db.comptes.map(c => ({ id: c.id, nom: c.nom, email: c.email, role: c.role }));
  res.json(comptes);
});

// module.exports : on partage le router avec server.js.
module.exports = router;
