# Guide de présentation — Bibliothèque cloud native (M206)

> Présentation du **samedi 12/12/2026** : un stagiaire présente le projet complet, en détaillant tout ce qui a été vu dans le cours. Ce guide sert au stagiaire qui présente **et** à l'enseignant qui explique.

## Comment utiliser ce guide

- **Le stagiaire qui présente** : suit le plan étape par étape. Pour chaque étape, il **montre** (le code, les commandes, le résultat) et il **explique** (les notions du cours). Il ne lit pas les fiches : il les a lues avant, et il montre le code qui tourne.
- **L'enseignant** : il complète, il corrige, il pose les questions pièges de la dernière section. Il s'assure que chaque notion est comprise, pas seulement montrée.
- **La démo en direct** (dernière partie) se fait à la fin, une fois toutes les étapes expliquées : elle enchaîne le flux complet via la gateway.

## Durée proposée (45 minutes)

| Partie | Durée | Contenu |
| --- | --- | --- |
| Introduction | 5 min | Le cloud native, le monolithe vs les microservices, le cas bibliothèque |
| Étape 0 — Monolithe + Express | 10 min | L'API REST, Express en détail, les 5 routes des livres |
| Étape 1 — Découpage | 2 min | Copier, isoler, changer le port |
| Étape 2 — Adhérents et emprunts | 5 min | Les appels HTTP entre services, le retour |
| Étape 3 — Auth JWT + Bcrypt | 8 min | Le token, le hash, chiffrement vs hachage |
| Étape 4 — Paiement | 3 min | L'amende : 5 MAD par jour de retard |
| Étape 5 — Notifications | 2 min | Les emprunts en retard, les rappels |
| Étape 6 — Gateway | 5 min | Le point d'entrée unique, la protection, les 3 pièges |
| Étapes 7-8 — À venir | 2 min | MongoDB, Docker et cloud : le plan |
| Démo en direct | 3 min | Le flux complet via la gateway |
| **Total** | **45 min** | |

## Introduction — le cloud native (5 min)

**Montrer :** le schéma d'architecture du [README](README.md) (Mermaid) et le tableau monolithe vs microservices de [l'introduction](cours/00-introduction.md).

**Expliquer :**

- Une application **cloud native** est pensée pour tourner dans le cloud : microservices, conteneurs, livraison continue, Infrastructure as Code, culture DevOps.
- **Monolithe** : une seule application, tout ensemble. Simple au début, difficile quand ça grandit.
- **Microservices** : plusieurs petits services, chacun indépendant, chacun avec ses propres données. On déploie un service à la fois, une panne touche un seul service.
- **Le cas bibliothèque** : un catalogue de livres, des adhérents qui empruntent, des amendes, une authentification, une gateway.
- **Une API, c'est un contrat** : une requête (méthode + URL) → une réponse (JSON + code de statut). La ressource est dans l'URL, l'action dans la méthode.

**Question piège :** « Le monolithe, c'est mauvais ? » → Non. Il est simple, c'est le bon point de départ. On le découpe quand il devient trop gros pour une seule équipe.

## Étape 0 — Le monolithe livres + Express (10 min)

**Montrer :** `code/monolithe/` — `server.js`, `data/livres.js`, `routes/livres.js`. Démarrer le serveur, puis `curl http://localhost:3000/livres` et `curl http://localhost:3000/livres/999`.

**Expliquer :**

- **L'API REST** : ressource (`/livres`), représentation (JSON), méthodes HTTP (GET, POST, PUT, PATCH, DELETE), codes de statut (200, 201, 204, 400, 401, 404, 500). La règle d'or : jamais de verbe dans l'URL.
- **Express** : une bibliothèque, pas un langage. `express()` crée l'application, `app.listen()` la démarre, `Router` regroupe les routes d'une ressource.
- **Les middlewares** : `express.json()` (lit le JSON, sinon `req.body` est vide), le middleware 404 (après les routes), le middleware d'erreur (4 arguments, 400 pour un JSON invalide, sinon 500).
- **`req` et `res`** : `req.params` (l'id dans l'URL), `req.query` (après le `?`, exemple `?disponible=true`), `req.body` (le JSON envoyé) ; `res.json()` + `res.status()` pour répondre.
- **Les routes modulaires** : `server.js` (point d'entrée), `routes/` (les routes), `data/` (les données en mémoire).

**Commandes à lancer :**

```bash
cd code/monolithe && node server.js
curl http://localhost:3000/livres
curl "http://localhost:3000/livres?disponible=true"
curl http://localhost:3000/livres/999
curl -X POST -H "Content-Type: application/json" -d '{titre:' http://localhost:3000/livres
```

**Résultat attendu :** la liste des livres, le filtre ne montre que les livres disponibles, `404 {"erreur":"Livre introuvable"}`, et `400 {"erreur":"JSON invalide"}` pour le JSON cassé.

**Question piège :** « Pourquoi PUT et pas PATCH pour modifier un livre ? » → PUT remplace tout l'objet (c'est ce que demande l'exercice du Cours 2), PATCH ne change qu'un champ.

## Étape 1 — Découpage : livres-service (2 min)

**Montrer :** `code/livres-service/` à côté de `code/monolithe/` — les fichiers `data/` et `routes/` sont identiques, seul `server.js` change (le port : 4000).

**Expliquer :** découper, ce n'est pas réécrire : on isole du code qui marche déjà. Chaque microservice a son propre port et son propre dossier. Le monolithe (3000) et le service (4000) peuvent tourner en même temps.

**Commandes à lancer :**

```bash
cd code/livres-service && node server.js
curl http://localhost:4000/livres
```

## Étape 2 — Adhérents et emprunts (5 min)

**Montrer :** `code/adherents-service/routes/adherents.js` (le CRUD classique) et `code/emprunts-service/routes/emprunts.js` (la route POST avec ses 4 étapes).

**Expliquer :**

- Un service ne lit **jamais** les données d'un autre : il l'appelle en HTTP (`fetch`, `await`).
- Créer un emprunt, c'est 4 étapes : vérifier l'adhérent (4003), vérifier le livre (4000), créer l'emprunt, marquer le livre indisponible (PUT).
- Le retour (`PUT /emprunts/:id/retour`) fait l'inverse : `rendu: true`, `dateRetourEffectif` = aujourd'hui, livre de nouveau disponible.
- `dateRetour` est la **date limite** (14 jours par défaut). `dateRetourEffectif` est la vraie date de retour — elle servira pour l'amende.
- Les données de départ sont cohérentes entre les services : l'emprunt 1 concerne le livre 2, déjà indisponible.

**Commandes à lancer :**

```bash
curl -X POST -H "Content-Type: application/json" -d '{"livreId":1,"adherentId":1}' http://localhost:4001/emprunts
curl http://localhost:4000/livres/1
curl -X PUT http://localhost:4001/emprunts/3/retour
```

**Résultat attendu :** `201` (emprunt créé), puis le livre 1 devient `"disponible":false`, puis le retour renvoie `200` avec `"rendu":true`.

**Question piège :** « Pourquoi l'emprunt ne contient que des `id`, pas les objets complets ? » → Parce que les livres et les adhérents appartiennent à d'autres services. Un service ne possède que ses propres données.

## Étape 3 — Authentification JWT + Bcrypt (8 min)

**Montrer :** les schémas Mermaid de [la fiche auth](cours/04-auth.md) (flux JWT, flux Bcrypt, chiffrement vs hachage), puis `code/auth-service/routes/auth.js` (inscription, connexion, `verifierToken`).

**Expliquer :**

- **JWT** : un token signé en 3 parties (`header.payload.signature`). Le header dit l'algorithme (HS256), le payload porte l'id, l'email et le rôle (+ `iat` et `exp`), la signature prouve que le token n'a pas été modifié (HMAC avec le SECRET). Le token expire après 1 heure.
- **Le flux** : inscription → connexion → token → le client renvoie le token dans `Authorization: Bearer <token>` → la gateway le fait vérifier par auth-service (`GET /auth/verifier`).
- **Pas de session côté serveur** : le serveur ne garde rien, il vérifie juste la signature à chaque fois.
- **Bcrypt** : le mot de passe est **haché** avec un sel (60 caractères : `$2a$` + coût + sel + hash). `hash` à l'inscription, `compare` à la connexion. On ne stocke jamais un mot de passe en clair.
- **Chiffrement vs hachage** : le chiffrement est **réversible** (on déchiffre avec une clé), le hachage est **irréversible** (on compare les hash). Bcrypt, c'est du hachage avec sel, pas du chiffrement.
- **401 vs 403** : 401 = « je ne sais pas qui tu es », 403 = « je sais qui tu es, mais tu n'as pas le droit ».

**Commandes à lancer :**

```bash
curl -X POST -H "Content-Type: application/json" -d '{"email":"admin@bibliotheque.ma","motDePasse":"admin123"}' http://localhost:4002/auth/connexion
curl http://localhost:4002/auth/verifier
curl -H "Authorization: Bearer $TOKEN" http://localhost:4002/auth/moi
```

**Résultat attendu :** la connexion renvoie `{"token":"eyJhbG..."}` ; sans token, `401 {"erreur":"Token manquant"}` ; avec le token, `200 {"valide":true,...}`.

**Question piège :** « On peut déchiffrer un hash bcrypt pour retrouver le mot de passe ? » → Non, c'est impossible par définition. On ne fait que comparer les hash.

## Étape 4 — Paiement (3 min)

**Montrer :** `code/paiement-service/routes/paiement.js` (le calcul de l'amende) et le tableau des exemples de [la fiche paiement](cours/05-paiement.md).

**Expliquer :**

- L'amende, c'est **5 MAD par jour de retard**, après la date limite. Rendu à temps = 0 MAD.
- Le calcul : si le livre est rendu, on compare la vraie date de retour avec la date limite ; sinon, on compare aujourd'hui. `Math.max(0, ...)` évite les montants négatifs.
- C'est paiement-service qui calcule (il appelle emprunts-service en HTTP), pas emprunts-service : chacun sa responsabilité.
- Une amende impayée ne peut pas être créée deux fois, une amende payée ne peut pas être payée deux fois.

**Commandes à lancer :**

```bash
curl -X POST -H "Content-Type: application/json" -d '{"empruntId":1}' http://localhost:4004/paiement/amendes
curl -X POST -H "Content-Type: application/json" -d '{"amendeId":1}' http://localhost:4004/paiement/paiements
```

**Résultat attendu :** l'emprunt 1 (date limite 2026-11-28, non rendu) donne 7 jours × 5 MAD = **35 MAD** (le nombre de jours dépend de la date du test), puis le paiement renvoie `201` et l'amende passe à `"payee":true`.

## Étape 5 — Notifications (2 min)

**Montrer :** `code/notification-service/routes/notifications.js` (le `filter` et le `map`).

**Expliquer :**

- Un emprunt est en retard quand il n'est **pas rendu** ET que sa **date limite est dépassée**.
- Notification-service lit les emprunts en HTTP, puis il filtre (`filter`) et il transforme (`map`) pour calculer les jours de retard.
- « Envoyer » un rappel, ici, c'est l'enregistrer et l'afficher dans le terminal (`console.log`). Le vrai envoi (email, SMS) viendra plus tard.

**Commandes à lancer :**

```bash
curl http://localhost:4005/notifications/rappels
curl -X POST -H "Content-Type: application/json" -d '{"empruntId":1}' http://localhost:4005/notifications/rappels
```

**Résultat attendu :** la liste contient l'emprunt 1 en retard, puis `201` avec le rappel créé, et le terminal affiche `Rappel envoyé pour l'emprunt 1 : ...`.

## Étape 6 — Gateway (5 min)

**Montrer :** les deux schémas Mermaid de [la fiche gateway](cours/07-gateway.md) (architecture + flux de protection), puis `code/gateway/server.js` (la table de routage, `proteger`, le `fetch`).

**Expliquer :**

- La gateway est le **seul point d'entrée** : le client ne connaît que le port 3000. Elle route, elle ne fait pas de métier.
- **La protection** : `/auth` est public, `GET /livres` est public (le catalogue), tout le reste exige un token. La gateway ne vérifie pas le token elle-même : elle appelle `GET /auth/verifier` sur auth-service.
- **Les 3 pièges** : faire suivre le header `Authorization` (sinon 401 derrière la gateway), gérer le **204** (corps vide : jamais appeler `.json()` dessus), ne pas planter quand un service est arrêté (**503**, pas un crash).
- Le monolithe et la gateway utilisent tous les deux le port 3000 : on ne les fait pas tourner en même temps.

**Commandes à lancer :**

```bash
curl http://localhost:3000/livres
curl http://localhost:3000/emprunts
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/emprunts
```

**Résultat attendu :** `200` pour le catalogue sans token, `401 {"erreur":"Token manquant"}` sans token sur `/emprunts`, `200` avec le token.

**Question piège :** « Pourquoi la gateway ne vérifie pas le token elle-même ? » → Parce que seul auth-service connaît le SECRET. La gateway délègue la vérification, comme les autres services délèguent leurs données.

## Étapes 7-8 — À venir (2 min)

**Montrer :** [la fiche MongoDB](cours/08-mongodb.md) et [la fiche Docker](cours/09-docker-cloud.md).

**Expliquer :**

- **Étape 7 — MongoDB** : remplacer les tableaux en mémoire par une vraie base. **Une base par service**, jamais une base partagée (`livres_db`, `emprunts_db`, `auth_db`, `adherents_db`, `paiements_db`, `notifications_db`). Les données survivront au redémarrage. Les `id` deviendront des ObjectId Mongo.
- **Étape 8 — Docker et cloud** : un `Dockerfile` par service (et pour la gateway), un `docker-compose.yml` pour tout lancer en une commande, un pipeline CI/CD (tests automatiques + construction des images + déploiement), et les secrets (comme le SECRET JWT) en variables d'environnement, jamais en dur dans le code.

## Démo en direct (3 min)

Tous les services tournent (4000 à 4005 + gateway 3000). Le flux complet, via la gateway uniquement :

```bash
# 1. Inscription + connexion : on récupère le token.
curl -X POST -H "Content-Type: application/json" \
  -d '{"nom":"Démo","email":"demo@example.com","motDePasse":"demo123"}' \
  http://localhost:3000/auth/inscription
TOKEN=$(curl -s -X POST -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","motDePasse":"demo123"}' \
  http://localhost:3000/auth/connexion | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')

# 2. Catalogue public (sans token), puis création d'un adhérent et d'un livre (avec token).
curl http://localhost:3000/livres
curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"nom":"Adhérent Démo","email":"adherent-demo@example.com","abonnement":"mensuel"}' \
  http://localhost:3000/adherents
curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"titre":"Livre Démo","auteur":"Auteur Démo"}' \
  http://localhost:3000/livres

# 3. Emprunt, amende (date limite dépassée), rappel, retour, paiement, suppressions.
# (Remplacer les id 4 par les id renvoyés par les appels précédents.)
curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"livreId":4,"adherentId":4,"dateRetour":"2026-11-30"}' \
  http://localhost:3000/emprunts
curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"empruntId":4}' \
  http://localhost:3000/paiement/amendes
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/notifications/rappels
curl -X PUT -H "Authorization: Bearer $TOKEN" http://localhost:3000/emprunts/4/retour
curl -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:3000/emprunts/4
```

**Résultat attendu :** `201` à chaque création, l'amende à **25 MAD** (5 jours de retard × 5 MAD), le rappel qui liste l'emprunt, le retour à `200`, et les DELETE à `204` (corps vide).

## Questions fréquentes (pour l'enseignant)

- **« Pourquoi CommonJS (`require`) et pas ESM (`import`) comme en React ? »** → C'est le même résultat, une autre syntaxe. `require` charge déjà chaque librairie une seule fois (Node met les modules en cache). Et la performance est la même : mesuré sur cette API, `require` et `import` donnent les mêmes débits (environ 1 300 à 2 200 requêtes/s, les écarts sont du bruit de mesure). React utilise `import` parce qu'il y a un bundler derrière. En Node pur, la doc d'Express utilise `require` — plus simple pour débuter.
- **« Pourquoi pas de base de données tout de suite ? »** → On découpe d'abord, on persiste ensuite (étape 7). Les données en mémoire suffisent pour apprendre les routes, les appels HTTP et le JWT.
- **« Pourquoi une gateway ? »** → Un seul port pour le client, un seul endroit où changer un port de service, et un seul endroit où vérifier le token.
- **« 401 ou 403 ? »** → 401 = « je ne sais pas qui tu es », 403 = « je sais qui tu es, mais tu n'as pas le droit ».
- **« Chiffrement ou hachage pour le mot de passe ? »** → Hachage (bcrypt, avec sel). Le chiffrement est réversible, le hachage ne l'est pas — et c'est ce qu'on veut pour un mot de passe.
- **« Que se passe-t-il si un service est arrêté ? »** → La gateway renvoie 503, elle ne plante pas. Les autres services continuent.

## Checklist avant la présentation

- [ ] `node_modules` présent dans chaque dossier de `code/` (sinon `npm install` chez soi, avec connexion).
- [ ] Aucun autre serveur sur les ports 3000 et 4000 à 4005 (sinon `EADDRINUSE`).
- [ ] Les 7 services démarrés dans l'ordre, un terminal par service (la gateway en dernier).
- [ ] Le monolithe **arrêté** (il utilise aussi le port 3000).
- [ ] Le compte admin de départ noté : `admin@bibliotheque.ma` / `admin123`.
- [ ] Les fiches du dossier `cours/` ouvertes, pour montrer le code pendant la présentation.
