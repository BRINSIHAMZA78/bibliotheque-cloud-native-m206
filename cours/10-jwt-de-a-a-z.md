# Annexe : JWT de A à Z

> JWT, c'est le jeton que notre `auth-service` donne à la connexion, et que la gateway vérifie à chaque appel protégé. Cette fiche explique tout : ce que c'est, d'où ça vient, qui l'utilise, à quoi ressemble un vrai token, et chaque détail dedans.

## Objectif

À la fin de cette fiche, tu sais :

- dire ce qu'est un JWT et pourquoi il existe ;
- raconter son histoire (dates, auteurs, standard) ;
- nommer les grandes entreprises qui l'utilisent, et pour quoi ;
- lire un vrai token : ses 3 parties, et ce que contient chacune ;
- expliquer comment la signature protège le token ;
- éviter les erreurs classiques avec JWT.

## 1. C'est quoi, JWT ?

**JWT = JSON Web Token.** On le prononce « jot » (comme le mot anglais *jot*, « petite note »).

C'est un **jeton** : une petite chaîne de caractères que le serveur donne au client après la connexion. Le client la renvoie à chaque appel, dans le header `Authorization`, pour prouver qui il est — sans que le serveur ait besoin de retenir quoi que ce soit.

Trois idées à retenir :

1. **Compact** : un token tient dans une ligne, on peut le mettre dans un header HTTP ou une URL.
2. **Autonome (*self-contained*)** : il contient lui-même les informations (qui tu es, ton rôle, jusqu'à quand il est valable). Le serveur n'a pas besoin d'aller chercher en base de données.
3. **Signé** : le serveur signe le token avec un secret. Si quelqu'un modifie le contenu, la signature ne correspond plus et le serveur refuse.

Dans notre projet : après `POST /auth/connexion`, `auth-service` crée le token avec `jwt.sign`. Le client l'envoie ensuite comme `Authorization: Bearer <token>`. La gateway le fait vérifier par `auth-service` (`GET /auth/verifier`, avec `jwt.verify`) avant de faire suivre l'appel.

### L'image à garder en tête : JWT, c'est un passeport

![Un passeport avec un tampon doré](images/jwt-passeport.webp)

Imagine un passeport :

- **Le passeport, c'est le token.** Il contient tes informations (nom, photo, date de validité) — comme le payload contient ton id, ton email et ton rôle.
- **Le tampon doré, c'est la signature.** C'est le pays qui l'a mis. Si quelqu'un change une page du passeport, le tampon ne correspond plus — on voit tout de suite que c'est faux. Pareil pour JWT : si on change le contenu, la signature ne correspond plus et le serveur refuse.
- **La date de validité, c'est `exp`.** Un passeport expiré ne passe plus la frontière. Un token expiré ne passe plus la gateway.
- **Le contrôleur, c'est le serveur.** Il regarde le passeport, vérifie le tampon et la date — il n'a pas besoin d'appeler ton pays pour savoir qui tu es. C'est pour ça que JWT est « autonome » : tout est dans le token.

## 2. L'histoire de JWT

| Date | Ce qui se passe |
| --- | --- |
| **Décembre 2010** | Un premier brouillon de JWT est publié à l'IETF (l'organisme qui standardise internet). L'idée : un format de jeton simple, en JSON. |
| **Septembre 2011** | L'IETF crée le groupe de travail **JOSE** (*JSON Object Signing and Encryption*) pour standardiser la signature et le chiffrement en JSON. |
| **Février 2014** | **OpenID Connect 1.0** est publié. Il utilise JWT comme format de son jeton d'identité. C'est ce qui lance l'adoption massive : Google, Microsoft et Okta l'utilisent. |
| **Mai 2015** | JWT devient un standard officiel : **RFC 7519**. En même temps, toute sa famille est publiée : RFC 7515 (JWS, la signature), RFC 7516 (JWE, le chiffrement), RFC 7517 (JWK, les clés), RFC 7518 (JWA, les algorithmes). |
| **Juillet 2015** | Auth0 lance le site **jwt.io** et un nouveau logo pour JWT. À ce moment-là, on compte déjà 972 projets GitHub sur JWT et plus de 2 600 questions sur StackOverflow. Auth0 écrit : « Si tu utilises Android, AWS, Microsoft Azure, Salesforce ou Google, tu utilises déjà JWT. » |
| **Mai 2025** | Les 10 ans de JWT (RFC 7519). Le standard est partout : OAuth 2.0, OpenID Connect, les API, les applications mobiles. |

**Les auteurs du standard (RFC 7519)** : Michael B. Jones (Microsoft), John Bradley (Ping Identity) et Nat Sakimura (NRI). Le standard a été co-conçu avec OpenID Connect.

**Auth0, c'est qui ?** Une entreprise spécialisée dans l'authentification (aujourd'hui partie d'Okta). C'est elle qui a popularisé JWT : le site jwt.io (pour décoder un token dans le navigateur), les librairies dans tous les langages, et beaucoup d'articles. Notre librairie `jsonwebtoken` (Node.js) fait partie de cet écosystème.

## 3. L'image du token : 3 parties séparées par des points

Un token JWT, c'est **3 parties collées avec des points** : `partie1.partie2.partie3`.

![Anatomie d'un token JWT](images/token-jwt.svg)

Un token, c'est comme 3 pièces de puzzle collées : si tu enlèves ou changes une pièce, le tout ne va plus ensemble.

![Les 3 pièces du token : header, payload, signature](images/jwt-trois-pieces.webp)

Voici un **vrai token**, généré avec notre `auth-service` (même secret, même code) le 05/12/2026 à 11:48, valable 1 heure (jusqu'à 12:48) :

```text
<redacted>
```

Découpé en 3 parties :

| Partie | Contenu | Rôle |
| --- | --- | --- |
| **1 — Header** | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9` | Dit comment le token est signé |
| **2 — Payload** | `eyJpZCI6MSwiZW1haWwiOiJhZG1pbkBiaWJsaW90aGVxdWUubWEiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY0NzEyOTksImV4cCI6MTc5NjQ3NDg5OX0` | Dit qui tu es et jusqu'à quand le token est valable |
| **3 — Signature** | `hj7HovLUSnosD6MhobBm3BZitJDO-q_P9o0IIBWTi5U` | Prouve que le token vient bien du serveur et n'a pas été modifié |

Le token fait **200 caractères** au total. Chaque partie est en **Base64URL** (une façon d'écrire des données en lettres, chiffres, `-` et `_`, sans caractères interdits dans une URL).

> Ce token est déjà expiré quand tu lis cette fiche (il n'était valable que jusqu'à 12:48 le 05/12/2026). C'est normal — et c'est exactement le but : après la date d'expiration, le serveur refuse le token. La section 10 t'explique comment en générer un frais.

## 4. Les détails du token, partie par partie

### 4.1. Le header : comment le token est signé

Le header décodé :

```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

- **`alg`** : l'algorithme de signature. Ici **HS256** = HMAC avec SHA-256 (une signature avec un secret partagé). C'est l'algorithme de notre projet, et le plus courant pour débuter. Il existe aussi **RS256** (signature avec une paire de clés publique/privée, utilisée par les grandes plateformes).
- **`typ`** : le type de token. Ici `JWT`, pour dire « ceci est un JWT ».

### 4.2. Le payload : les données (*claims*)

Le payload décodé :

```json
{
  "id": 1,
  "email": "admin@bibliotheque.ma",
  "role": "admin",
  "iat": 1796471299,
  "exp": 1796474899
}
```

Un *claim*, c'est une affirmation : « je dis que... ». Il y a 3 sortes de claims :

**Les claims enregistrés (définis par le standard RFC 7519)** — ce sont des noms réservés, avec une signification fixe :

| Claim | Signification | Exemple |
| --- | --- | --- |
| `iss` | *Issuer* : qui a créé le token | `"bibliotheque"` |
| `sub` | *Subject* : de qui parle le token | `"1"` (l'id de l'utilisateur) |
| `aud` | *Audience* : pour qui le token est fait | `"bibliotheque-api"` |
| `exp` | *Expiration* : jusqu'à quand il est valable (en secondes depuis le 01/01/1970) | `1796474899` = 05/12/2026, 12:48 |
| `nbf` | *Not Before* : à partir de quand il est valable | `1796471299` |
| `iat` | *Issued At* : quand il a été créé | `1796471299` = 05/12/2026, 11:48 |
| `jti` | *JWT ID* : un identifiant unique du token | `"abc-123"` |

**Les claims publics** : des noms que tout le monde utilise de la même façon (par exemple `name`, `email`), sans être dans le standard.

**Les claims privés (les nôtres)** : ce que l'application ajoute pour ses besoins. Dans notre token :

| Claim | Valeur | Ce que ça veut dire |
| --- | --- | --- |
| `id` | `1` | L'identifiant du compte dans notre base |
| `email` | `admin@bibliotheque.ma` | L'email du compte |
| `role` | `admin` | Le rôle : `admin`, `bibliothécaire` ou `adhérent` |

`iat` et `exp` sont des nombres de secondes depuis le 01/01/1970 (on appelle ça un *timestamp Unix*). `exp - iat = 3600` : le token est valable 3 600 secondes, soit **1 heure** — c'est la durée choisie dans notre `auth-service`.

### 4.3. La signature : le sceau qui protège tout

La signature est calculée comme ça :

```text
HMACSHA256(
  base64url(header) + "." + base64url(payload),
  SECRET
)
```

En français : on prend le header encodé + un point + le payload encodé, et on les signe avec le **SECRET** — une clé que seul le serveur connaît (chez nous : `secret-dev-bibliotheque`, dans `auth-service`, jamais dans le code du client).

Pourquoi ça protège :

1. **Si quelqu'un change le payload** (par exemple, il remplace `"role":"adherent"` par `"role":"admin"`), la signature ne correspond plus au contenu. Quand le serveur recalcule la signature, il obtient autre chose → il refuse le token (401).
2. **Personne ne peut créer une fausse signature** sans connaître le SECRET.
3. **Le serveur n'a rien à retenir** : pour vérifier, il recalcule la signature et compare. Pas de base de données, pas de session.

C'est pour ça que JWT est parfait pour les microservices : chaque service peut vérifier le token tout seul, avec le même secret, sans appeler personne.

![Une enveloppe fermée par un sceau de cire : la signature protège le contenu](images/jwt-enveloppe-sceau.webp)

Comme une enveloppe fermée par un sceau de cire : tout le monde peut voir l'enveloppe, mais si quelqu'un l'ouvre et change la lettre, le sceau est cassé — on le voit tout de suite. La signature, c'est le sceau. Le secret, c'est la clé qui permet de faire le sceau.

### 4.4. Base64URL : un encodage, pas du chiffrement

Attention, c'est le piège le plus courant :

- **Le payload est encodé, pas chiffré.** N'importe qui peut décoder les parties 1 et 2 (par exemple sur jwt.io) et lire `email` et `role`.
- **Ne mets JAMAIS de secret dans un token** : pas de mot de passe, pas de numéro de carte, pas de donnée privée.
- La signature, elle, n'est pas lisible : c'est une suite de caractères sans signification, qui sert seulement à vérifier.

Pour décoder une partie en Node.js :

```js
// Buffer.from(texte, 'base64url') : décode le Base64URL en texte lisible.
const header = Buffer.from('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9', 'base64url').toString();
console.log(header); // {"alg":"HS256","typ":"JWT"}
```

## 5. Le flux complet : de la connexion à la vérification

![Flux complet : de la connexion à la vérification](images/flux-jwt.svg)

Étape par étape, avec notre projet :

1. **Inscription** : `POST /auth/inscription` — le mot de passe est haché avec bcrypt, le compte est créé. Aucun token n'est renvoyé.
2. **Connexion** : `POST /auth/connexion` — le serveur compare le mot de passe avec `bcrypt.compare`. Si c'est bon, il crée le token (`jwt.sign`) et le renvoie.
3. **Le client garde le token** et l'envoie à chaque appel protégé, dans le header `Authorization: Bearer <token>`.
4. **La gateway** reçoit l'appel. Si la route est protégée, elle appelle `GET /auth/verifier` avec le même header.
5. **auth-service vérifie** avec `jwt.verify` : la signature est-elle bonne ? Le token est-il expiré ? Si oui aux deux, le token est valable.
6. **La gateway fait suivre** l'appel vers le bon service, en gardant le header `Authorization`.

## 6. Les grandes entreprises qui utilisent JWT

JWT n'est pas un jouet pour les cours : c'est le standard d'authentification du web moderne. Voici qui l'utilise, et pour quoi :

| Entreprise / Service | Où est JWT ? | Pourquoi ? |
| --- | --- | --- |
| **Microsoft — Azure AD** | Les tokens d'accès de toute la plateforme d'authentification Microsoft, et de l'API Microsoft Graph, sont des JWT. | Des millions d'utilisateurs et d'applications : un token autonome, vérifiable par chaque service sans base centrale. |
| **Google — « Se connecter avec Google »** | Le bouton « Se connecter avec Google » repose sur OpenID Connect : le jeton d'identité reçu est un JWT. | Le même format partout sur le web, reconnu par tous les langages. |
| **Google — Firebase Auth** | Les tokens d'identité Firebase (applications mobiles et web) sont des JWT. | Les applications mobiles envoient le token à chaque appel, sans session côté serveur. |
| **Amazon — AWS Cognito** | Les tokens d'identité et d'accès de Cognito (le service d'authentification d'AWS) sont des JWT. | Authentification pour les applications web et mobiles hébergées sur AWS. |
| **Auth0 (Okta)** | Toute la plateforme est construite sur JWT et OpenID Connect. Clients connus : Mozilla, Siemens, Docker. | Auth0 a popularisé JWT : c'est elle qui a créé jwt.io et les librairies les plus utilisées. |
| **Okta** | Plateforme d'identité d'entreprise : les tokens émis sont des JWT. | Les entreprises l'utilisent pour que leurs employés se connectent une seule fois à toutes leurs applications. |
| **Salesforce, Android** | Cités dès 2015 par Auth0 : « Si tu utilises Android, AWS, Microsoft Azure, Salesforce ou Google, tu utilises déjà JWT. » | JWT est partout, même quand on ne le voit pas. |
| **Kubernetes** | Les tokens des comptes de service (pour que les applications parlent à l'API Kubernetes) sont des JWT. | Un format standard, vérifiable par le serveur d'API sans base de données. |
| **GitHub Actions** | Les tokens temporaires donnés aux workflows pour accéder au cloud sont des JWT. | Des tokens de courte durée, signés, pour des tâches automatiques. |

En résumé : quand tu te connectes avec Google, quand une application mobile parle à Firebase, quand un employé se connecte à son entreprise avec Okta — il y a un JWT quelque part.

## 7. JWT vs session : la différence

Avant JWT, on utilisait les **sessions** : le serveur gardait en mémoire « l'utilisateur 1 est connecté », et donnait au client un simple numéro de session. Comparaison :

|  | Session | JWT |
| --- | --- | --- |
| **Où sont les infos ?** | Sur le serveur (en mémoire ou en base) | Dans le token lui-même |
| **Le serveur doit-il retenir ?** | Oui, chaque connexion | Non, rien à retenir |
| **Plusieurs serveurs ?** | Il faut partager les sessions entre serveurs (compliqué) | Chaque serveur vérifie tout seul avec le secret (simple) |
| **Si le serveur redémarre ?** | Les sessions en mémoire sont perdues | Rien n'est perdu, les tokens restent valables |
| **Révocation ?** | Facile : on supprime la session | Difficile : on ne peut pas « supprimer » un token, il faut attendre son expiration (d'où des durées courtes + *refresh token*) |
| **Taille ?** | Petite (juste un id) | Plus grosse (toutes les infos dedans) |

C'est pour ça que JWT a gagné avec les microservices et le cloud : beaucoup de serveurs, pas de mémoire partagée, chacun vérifie tout seul.

## 8. Les erreurs à ne jamais faire

1. **Ne jamais mettre de secret dans le payload.** Le payload est lisible par tout le monde. Mot de passe, numéro de carte, donnée privée : jamais dans un token.
2. **Toujours une date d'expiration (`exp`).** Un token sans expiration, volé une fois, est valable pour toujours. Chez nous : 1 heure.
3. **Ne jamais accepter `alg: none`.** Un token avec l'algorithme `none` n'a pas de signature : n'importe qui peut le fabriquer. Notre `jsonwebtoken` le refuse par défaut.
4. **Ne jamais mettre le SECRET dans le code du client, ni sur GitHub.** Le secret ne vit que côté serveur (chez nous : variable d'environnement `JWT_SECRET`, avec une valeur par défaut pour le cours seulement).
5. **Toujours envoyer le token en HTTPS.** En HTTP (sans S), n'importe qui sur le réseau peut le voler.
6. **Ne pas croire que JWT = chiffrement.** JWT signe, il ne chiffre pas (sauf JWE, la version chiffrée, hors de ce cours). Le payload est lisible.

## 9. Exemple Express : un mini-serveur JWT, pas à pas

Un seul fichier, 4 routes, et que du code déjà vu dans le cours : `req.body`, `req.headers`, `jwt.sign`, `jwt.verify`. Le fichier complet est dans [`cours/exemples/exemple-jwt-express.js`](exemples/exemple-jwt-express.js) — tu peux le copier tel quel.

### Étape 1 : créer le dossier et installer

```bash
mkdir exemple-jwt
cd exemple-jwt
npm init -y
npm install express@4.21.2 jsonwebtoken@9.0.2
```

- `mkdir exemple-jwt` : crée le dossier. `cd exemple-jwt` : on entre dedans.
- `npm init -y` : crée le `package.json`. `npm install ...` : installe Express et jsonwebtoken (les mêmes versions que le cours).

### Étape 2 : le code

```js
// Exemple JWT minimal avec Express — un seul fichier.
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
```

### Étape 3 : lancer et tester (2e terminal pour les `curl`)

Lance le serveur :

```bash
node exemple-jwt-express.js
```

Tu dois voir : `Exemple JWT : http://localhost:3000`

| Test | Commande | Ce que tu dois voir |
| --- | --- | --- |
| 1. Page publique | `curl http://localhost:3000/public` | `{"message":"Tout le monde peut voir cette page"}` |
| 2. Protégée SANS token | `curl http://localhost:3000/profil` | 401 `{"erreur":"Pas de token : connecte-toi d’abord"}` |
| 3. Mauvais mot de passe | `curl -X POST http://localhost:3000/connexion -H "Content-Type: application/json" -d '{"email":"admin@bibliotheque.ma","motDePasse":"faux"}'` | 401 `{"erreur":"Email ou mot de passe incorrect"}` |
| 4. Connexion | `curl -X POST http://localhost:3000/connexion -H "Content-Type: application/json" -d '{"email":"admin@bibliotheque.ma","motDePasse":"admin123"}'` | `{"token":"eyJ..."}` — copie le token, il fait 200 caractères |
| 5. Protégée AVEC le token | `curl http://localhost:3000/profil -H "Authorization: Bearer COLLE-LE-TOKEN-ICI"` | `{"message":"Bienvenue admin@bibliotheque.ma"}` |
| 6. Token modifié | Même commande qu'au test 5, avec une lettre en plus à la fin du token | 401 `{"erreur":"Token invalide ou expiré"}` |

### Ce qu'il faut retenir de l'exemple

- **`req.body.email`, `req.body.motDePasse`** : on lit directement dans `req.body`, comme dans tout le cours. Pas de déstructuration.
- **`jwt.sign`** crée le token, **`jwt.verify`** le vérifie.
- **Le gardien** (`verifierToken`) est le même que dans `auth-service` : il lit le header `Authorization`, coupe `Bearer `, vérifie la signature.
- **Le test 6 prouve que la signature protège** : changer une seule lettre du token suffit pour qu'il soit refusé.

## 10. Vérifier un token soi-même

### Sur le site jwt.io

1. Va sur [jwt.io](https://jwt.io).
2. Colle le token de la section 3 dans le champ. Le site découpe les 3 parties et les décode devant toi.
3. Change un caractère du payload : la signature devient invalide (le site l'affiche en rouge). C'est la preuve que la signature protège le contenu.

### En Node.js : générer un token frais

Le token de la section 3 est expiré. Pour en générer un qui marche maintenant, dans le dossier `auth-service` :

```bash
node -e "const jwt = require('jsonwebtoken'); console.log(jwt.sign({ id: 1, email: 'admin@bibliotheque.ma', role: 'admin' }, 'secret-dev-bibliotheque', { expiresIn: '1h' }));"
```

- `jwt.sign` : crée le token. Le 2e argument est le SECRET, le 3e dit qu'il expire dans 1 heure (`expiresIn: '1h'`).
- Copie le token affiché, puis vérifie-le avec la route de notre projet :

```bash
curl http://localhost:4002/auth/verifier -H "Authorization: Bearer <colle ton token ici>"
```

Si le token est bon, tu reçois `{"valide":true,...}`. S'il est expiré ou faux, tu reçois une erreur 401.

## 11. À retenir

- **JWT = JSON Web Token**, prononcé « jot » : un jeton compact, autonome et signé.
- **Standardisé en mai 2015 (RFC 7519)** par l'IETF, auteurs : Michael B. Jones (Microsoft), John Bradley (Ping Identity), Nat Sakimura (NRI). Popularisé par Auth0 (jwt.io).
- **3 parties** séparées par des points : header (l'algorithme), payload (les données, les *claims*), signature (la preuve).
- **Le payload est lisible par tout le monde** : jamais de secret dedans.
- **La signature protège** : si on modifie le contenu, elle ne correspond plus et le serveur refuse.
- **Toujours une expiration** : chez nous, 1 heure.
- **Utilisé par Microsoft, Google, Amazon, Auth0, Okta, Salesforce, Kubernetes, GitHub** — c'est le standard du web moderne.
- **Dans notre projet** : `auth-service` crée le token (`jwt.sign`), la gateway le fait vérifier (`jwt.verify`), le client le renvoie dans `Authorization: Bearer <token>`.

## Sources

- RFC 7519 — JSON Web Token (JWT), IETF, mai 2015 : https://datatracker.ietf.org/doc/html/rfc7519
- jwt.io — décoder un token et voir les librairies : https://jwt.io
- Wikipédia — JSON Web Token (histoire, structure, auteurs) : https://en.wikipedia.org/wiki/JSON_Web_Token
- Auth0 Blog — « 10 ans de JWT » et l'histoire de jwt.io (2015)
- Mike Jones (self-issued.info) — « Ten Years of JSON Web Token (JWT) and Preparing for the Future », mai 2025
