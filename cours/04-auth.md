# Étape 3 : authentification JWT

> Statut : **architecture cible.** Le plan et le code d'exemple sont définis, l'étape n'est pas encore construite ni testée en séance.

## Objectif

Créer **auth-service (port 4002)** : inscription, connexion, et protection des routes avec un token JWT et des rôles (admin, bibliothécaire, adhérent).

## Ce qu'on construit

### auth-service (port 4002)

Ses données : les comptes (email, mot de passe chiffré, rôle).

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| POST | `/auth/inscription` | Créer un compte |
| POST | `/auth/connexion` | Se connecter, recevoir un token JWT |
| GET | `/auth/moi` | Voir son propre profil (route protégée) |

### Comment marche JWT

1. Le stagiaire s'inscrit, puis se connecte avec son email et son mot de passe.
2. Le serveur vérifie le mot de passe et renvoie un **token JWT** : une chaîne signée qui prouve « je suis connecté, et voici mon rôle ».
3. Pour chaque appel protégé, le client envoie le token dans le header : `Authorization: Bearer <token>`.
4. Le serveur vérifie la signature du token. Si elle est bonne, il laisse passer. Sinon, il refuse avec `401`.

Le token n'est pas un mot de passe : il expire (par exemple après 1 heure), et il ne contient jamais le mot de passe.

### Les rôles

| Rôle | Peut faire |
| --- | --- |
| admin | Tout : gérer les livres, les adhérents, les comptes |
| bibliothécaire | Gérer les livres et les emprunts |
| adhérent | Voir le catalogue, voir ses propres emprunts |

## Commandes

À faire chez soi, avec connexion :

```bash
mkdir auth-service
cd auth-service
npm init -y
npm install express jsonwebtoken bcryptjs
```

`bcryptjs` chiffre les mots de passe. On l'utilise à la place de `bcrypt`, qui demande une compilation sous Windows.

## Code d'exemple (architecture cible, à construire en séance)

Inscription et connexion :

```js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const SECRET = 'change-moi-en-production';

// POST /auth/inscription — créer un compte
router.post('/inscription', async (req, res) => {
  const { nom, email, motDePasse, role } = req.body;
  const motDePasseChiffre = await bcrypt.hash(motDePasse, 10);
  const compte = {
    id: db.prochainId++,
    nom,
    email,
    motDePasse: motDePasseChiffre,
    role: role || 'adherent'
  };
  db.comptes.push(compte);
  res.status(201).json({ id: compte.id, nom: compte.nom, email: compte.email, role: compte.role });
});

// POST /auth/connexion — se connecter, recevoir un token
router.post('/connexion', async (req, res) => {
  const { email, motDePasse } = req.body;
  const compte = db.comptes.find(c => c.email === email);
  if (!compte) {
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  const ok = await bcrypt.compare(motDePasse, compte.motDePasse);
  if (!ok) {
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  const token = jwt.sign(
    { id: compte.id, role: compte.role },
    SECRET,
    { expiresIn: '1h' }
  );
  res.json({ token });
});
```

Middleware de protection, à mettre devant les routes protégées :

```js
// Vérifie le token. 401 si absent ou invalide.
function verifierToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Token manquant' });
  }
  const token = header.split(' ')[1];
  try {
    req.utilisateur = jwt.verify(token, SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ erreur: 'Token invalide' });
  }
}

// Vérifie le rôle. 403 si le rôle ne suffit pas.
function verifierRole(...rolesAutorises) {
  return (req, res, next) => {
    if (!rolesAutorises.includes(req.utilisateur.role)) {
      return res.status(403).json({ erreur: 'Accès interdit' });
    }
    next();
  };
}

// Exemple : seuls l'admin et le bibliothécaire ajoutent des livres
router.post('/livres', verifierToken, verifierRole('admin', 'bibliothecaire'), (req, res) => {
  // ...
});
```

## Vérification (à faire en séance)

1. Inscrire un compte adhérent (POST `/auth/inscription` sur 4002).
2. Se connecter (POST `/auth/connexion`) : on reçoit un token.
3. Appeler une route protégée sans token : `401 { "erreur": "Token manquant" }`.
4. Appeler la même route avec le token : ça passe.
5. Appeler une route admin avec un token adhérent : `403 { "erreur": "Accès interdit" }`.

## Erreurs fréquentes

- Oublier le mot `Bearer` devant le token dans le header `Authorization`.
- Utiliser un token expiré : il faut se reconnecter pour en recevoir un nouveau.
- `401` et `403` confondus : 401 = « je ne sais pas qui tu es » (pas de token ou token invalide), 403 = « je sais qui tu es, mais tu n'as pas le droit ».
- Mettre le `SECRET` en dur dans le code en production : il ira dans une variable d'environnement (étape 7).

## À retenir

- Le mot de passe est chiffré (bcryptjs), jamais stocké en clair.
- Le token JWT prouve l'identité et le rôle, il expire après 1 heure.
- 401 = non authentifié, 403 = non autorisé.
- Un seul service gère les comptes : auth-service. Les autres services vérifient le token, ils ne gèrent pas les mots de passe.
