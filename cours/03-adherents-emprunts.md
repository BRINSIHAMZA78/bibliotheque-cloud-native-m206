# Étape 2 : adhérents et emprunts

> Statut : **fait, testé.** Deux nouveaux microservices, construits et vérifiés avec curl.

## Objectif

Créer deux nouveaux microservices : **adhérents-service (port 4003)** et **emprunts-service (port 4001)**. Et apprendre la règle centrale des microservices : un service ne lit jamais les données d'un autre, il l'appelle en HTTP.

## Ce qu'on construit

### adhérents-service (port 4003)

Il gère les personnes inscrites à la bibliothèque. Ses données : les adhérents.

Un adhérent :

```json
{
  "id": 1,
  "nom": "Salma Bennani",
  "email": "salma@example.com",
  "abonnement": "annuel",
  "dateInscription": "2026-11-14"
}
```

`abonnement` vaut `'mensuel'` ou `'annuel'`. `dateInscription` est remplie automatiquement à la création.

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/adherents` | Lister tous les adhérents |
| GET | `/adherents/:id` | Afficher un adhérent |
| POST | `/adherents` | Inscrire un adhérent |
| PUT | `/adherents/:id` | Modifier un adhérent |
| DELETE | `/adherents/:id` | Supprimer un adhérent |

On peut filtrer avec `req.query` : `GET /adherents?abonnement=annuel` ne montre que les abonnements annuels.

### emprunts-service (port 4001)

Il gère les emprunts et les retours. Ses données : les emprunts. Il ne possède ni les livres, ni les adhérents — il connaît seulement leurs `id`.

Un emprunt :

```json
{
  "id": 1,
  "livreId": 2,
  "adherentId": 1,
  "dateEmprunt": "2026-11-14",
  "dateRetour": "2026-11-28",
  "rendu": false,
  "dateRetourEffectif": null
}
```

- `dateEmprunt` : le jour de l'emprunt (rempli automatiquement).
- `dateRetour` : la **date limite** de retour — 14 jours après l'emprunt par défaut, ou la date envoyée par le client.
- `rendu` : `false` tant que le livre n'est pas rendu.
- `dateRetourEffectif` : la vraie date de retour (`null` tant que le livre n'est pas rendu). Elle sert à calculer l'amende si le livre est rendu en retard (étape 4).

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/emprunts` | Lister tous les emprunts |
| GET | `/emprunts/:id` | Afficher un emprunt |
| POST | `/emprunts` | Créer un emprunt |
| PUT | `/emprunts/:id` | Remplacer un emprunt |
| PUT | `/emprunts/:id/retour` | Marquer un emprunt comme rendu |
| DELETE | `/emprunts/:id` | Supprimer un emprunt |

On peut filtrer avec `req.query` : `GET /emprunts?rendu=false` ne montre que les emprunts en cours.

> Note : `/retour` est traité comme une sous-ressource (l'action de retour), pas comme un verbe. La forme la plus pure serait `PUT /emprunts/:id` avec `{ "rendu": true }` — on a choisi la forme explicite pour que l'action soit lisible, et parce que le retour fait aussi autre chose : remettre le livre disponible.

## Comment emprunts appelle livres en HTTP

Pour créer un emprunt, le service doit vérifier deux choses : l'adhérent existe, et le livre est disponible. Il ne va pas lire les tableaux des autres services. Il les **appelle en HTTP**.

```text
emprunts-service (4001) ── GET /adherents/:id ──> adhérents-service (4003)
emprunts-service (4001) ── GET /livres/:id ──> livres-service (4000)
emprunts-service (4001) ── PUT /livres/:id ──> livres-service (4000)
```

`fetch` est intégré à Node.js 22+, aucune librairie à installer. `await` attend la réponse avant de continuer.

## Commandes

À faire chez soi, avec connexion (pas d'internet en salle). On crée deux services, l'un après l'autre. Chaque service a son propre dossier, son propre `package.json`, ses propres fichiers.

### A. adhérents-service (port 4003)

**Étape 1 — Retourne dans le dossier du projet :**

```bash
cd ..
```

- Ce que fait la commande : `cd ..` remonte d'un dossier. Tu étais dans `livres-service`, tu reviens dans `bibliotheque`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque`.

**Étape 2 — Crée le dossier du service :**

```bash
mkdir adherents-service
```

- Ce que fait la commande : elle crée un dossier qui s'appelle `adherents-service`, à côté des autres.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `adherents-service` dans la liste.

**Étape 3 — Entre dans ce dossier :**

```bash
cd adherents-service
```

- Ce que fait la commande : elle entre dans le dossier `adherents-service`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `adherents-service`.

**Étape 4 — Crée le fichier package.json :**

```bash
npm init -y
```

- Ce que fait la commande : elle crée `package.json` (la carte d'identité du service).
- Ce que tu dois voir : une ligne `Wrote to .../package.json:` puis le contenu du fichier.

**Étape 5 — Installe Express :**

```bash
npm install express@4.21.2
```

- Ce que fait la commande : elle télécharge Express (version 4.21.2, celle du cours) et l'installe dans `node_modules/`.
- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages`. Vérifie avec `ls` : `node_modules` et `package-lock.json` doivent apparaître.

**Étape 6 — Crée les dossiers `data` et `routes` :**

```bash
mkdir data routes
```

- Ce que fait la commande : elle crée les deux dossiers d'un coup.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `data` et `routes`.

**Étape 7 — Crée les 3 fichiers :**

Dans VS Code, crée `server.js` (à la racine), `data/adherents.js` (dans `data`) et `routes/adherents.js` (dans `routes`). Ou, dans le terminal :

```bash
touch server.js data/adherents.js routes/adherents.js
```

Ensuite, copie le code de la section « adhérents-service » ci-dessous dans chaque fichier.

**Étape 8 — Lance le service pour vérifier :**

```bash
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4003`. Arrête-le avec `Ctrl+C` avant de passer au service suivant.

### B. emprunts-service (port 4001)

**Étape 1 — Retourne dans le dossier du projet :**

```bash
cd ..
```

- Ce que fait la commande : `cd ..` remonte d'un dossier. Tu étais dans `adherents-service`, tu reviens dans `bibliotheque`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque`.

**Étape 2 — Crée le dossier du service :**

```bash
mkdir emprunts-service
```

- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `emprunts-service` dans la liste.

**Étape 3 — Entre dans ce dossier :**

```bash
cd emprunts-service
```

- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `emprunts-service`.

**Étape 4 — Crée le fichier package.json :**

```bash
npm init -y
```

- Ce que tu dois voir : une ligne `Wrote to .../package.json:` puis le contenu du fichier.

**Étape 5 — Installe Express :**

```bash
npm install express@4.21.2
```

- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages`. Vérifie avec `ls` : `node_modules` et `package-lock.json` doivent apparaître.

**Étape 6 — Crée les dossiers `data` et `routes` :**

```bash
mkdir data routes
```

- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `data` et `routes`.

**Étape 7 — Crée les 3 fichiers :**

Dans VS Code, crée `server.js` (à la racine), `data/emprunts.js` (dans `data`) et `routes/emprunts.js` (dans `routes`). Ou, dans le terminal :

```bash
touch server.js data/emprunts.js routes/emprunts.js
```

Ensuite, copie le code de la section « emprunts-service » ci-dessous dans chaque fichier.

**Étape 8 — Lance le service pour vérifier :**

```bash
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4001`. Arrête-le avec `Ctrl+C`.

## Code

### adhérents-service

Structure du projet :

```text
adherents-service/
├── data/
│   └── adherents.js     ← les données (tableau d'adhérents en mémoire)
├── routes/
│   └── adherents.js     ← les 5 routes des adhérents
├── package.json
└── server.js            ← point d'entrée, port 4003
```

`server.js` :

```js
// server.js — point d'entrée de adhérents-service.
// Microservice autonome, port 4003 : il gère seulement les adhérents.
// Il crée le serveur Express, branche les routes des adhérents,
// et démarre l'écoute sur le port 4003.

// require : on importe la librairie Express, installée avec npm.
const express = require('express');
// app : notre application Express (le serveur).
const app = express();
// PORT : le port d'écoute du service.
const PORT = 4003;

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

// On importe les routes des adhérents, définies dans routes/adherents.js.
const adherentsRoutes = require('./routes/adherents');
// Toutes les routes du fichier sont montées sous /adherents.
// Exemple : la route '/' du fichier devient '/adherents'.
app.use('/adherents', adherentsRoutes);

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

// On démarre le serveur : il écoute les appels sur le port 4003.
app.listen(PORT, () => {
  console.log(`Serveur démarré : http://localhost:${PORT}`);
});
```

`data/adherents.js` :

```js
// data/adherents.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les adhérents sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Un adhérent :
// - nom, email : l'identité de l'adhérent.
// - abonnement : 'mensuel' ou 'annuel' (l'abonnement payant de la bibliothèque).
// - dateInscription : la date d'inscription, remplie automatiquement à la création.

// db : un seul objet qui contient tout.
// adherents : le tableau des adhérents. prochainId : le prochain id à donner.
const db = {
  adherents: [
    { id: 1, nom: 'Salma Bennani', email: 'salma@example.com', abonnement: 'annuel', dateInscription: '2026-11-14' },
    { id: 2, nom: 'Youssef El Fassi', email: 'youssef@example.com', abonnement: 'mensuel', dateInscription: '2026-11-20' }
  ],
  prochainId: 3
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/adherents.js le récupère avec require('../data/adherents').
module.exports = db;
```

`routes/adherents.js` :

```js
// routes/adherents.js — les 5 routes de l'API adhérents.
// Chaque route = une méthode HTTP + une URL + une action.

// require : on importe Express.
const express = require('express');
// Router : un mini-serveur qui regroupe les routes des adhérents.
// server.js le monte sous /adherents.
const router = express.Router();
// On importe les données partagées (le tableau des adhérents).
const db = require('../data/adherents');

// Fonction utilitaire : la date du jour au format "2026-12-05".
// toISOString() donne "2026-12-05T08:30:00.000Z", slice(0, 10) garde les 10 premiers caractères.
function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

// GET /adherents — lister tous les adhérents.
// On peut filtrer avec req.query : /adherents?abonnement=annuel ne montre que les abonnements annuels.
// 200 (OK) : la réponse contient le tableau complet, en JSON.
router.get('/', (req, res) => {
  // req.query : les paramètres après le "?" dans l'URL (?abonnement=annuel).
  const resultat = db.adherents.filter((a) => {
    // ?abonnement=annuel : on ne garde que les abonnements annuels.
    if (req.query.abonnement !== undefined) {
      if (a.abonnement !== req.query.abonnement) return false;
    }
    return true;
  });
  res.json(resultat);
});

// GET /adherents/:id — afficher un seul adhérent.
// :id est un paramètre de l'URL : /adherents/2 donne id = "2".
router.get('/:id', (req, res) => {
  // parseInt : l'id dans l'URL est une chaîne ("2"), on le transforme en nombre (2).
  // find : cherche le premier adhérent dont l'id correspond. Il renvoie undefined si aucun ne correspond.
  const adherent = db.adherents.find(a => a.id === parseInt(req.params.id));
  // Si l'adhérent n'existe pas : 404 (Not Found), avec un message d'erreur en JSON.
  if (!adherent) {
    return res.status(404).json({ erreur: 'Adhérent introuvable' });
  }
  res.json(adherent);
});

// POST /adherents — inscrire un adhérent.
// Les données du nouvel adhérent arrivent dans req.body (le JSON envoyé par le client).
router.post('/', (req, res) => {
  // prochainId++ : on donne l'id libre, puis on l'augmente de 1 pour le prochain adhérent.
  // abonnement || 'mensuel' : si aucun abonnement n'est envoyé, on donne 'mensuel' par défaut.
  // dateInscription : la date du jour, remplie automatiquement.
  const nouvelAdherent = {
    id: db.prochainId++,
    nom: req.body.nom,
    email: req.body.email,
    abonnement: req.body.abonnement || 'mensuel',
    dateInscription: aujourdhui()
  };
  // push : on ajoute le nouvel adhérent à la fin du tableau.
  db.adherents.push(nouvelAdherent);
  // 201 (Created) : la ressource vient d'être créée. On renvoie l'adhérent créé.
  res.status(201).json(nouvelAdherent);
});

// PUT /adherents/:id — remplacer un adhérent.
// On écrase les champs avec les nouvelles valeurs reçues dans req.body.
router.put('/:id', (req, res) => {
  const adherent = db.adherents.find(a => a.id === parseInt(req.params.id));
  if (!adherent) {
    return res.status(404).json({ erreur: 'Adhérent introuvable' });
  }
  adherent.nom = req.body.nom;
  adherent.email = req.body.email;
  adherent.abonnement = req.body.abonnement;
  adherent.dateInscription = req.body.dateInscription;
  // 200 (OK) : on renvoie l'adhérent modifié.
  res.json(adherent);
});

// DELETE /adherents/:id — supprimer un adhérent.
router.delete('/:id', (req, res) => {
  // findIndex : comme find, mais il renvoie la position de l'adhérent dans le tableau (-1 si absent).
  const index = db.adherents.findIndex(a => a.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ erreur: 'Adhérent introuvable' });
  }
  // splice : on retire 1 élément du tableau, à la position trouvée.
  db.adherents.splice(index, 1);
  // 204 (No Content) : supprimé, rien à renvoyer. On envoie une réponse vide.
  res.status(204).send();
});

// module.exports : on partage le router avec server.js.
module.exports = router;
```

Le code complet est aussi dans le dossier [`code/adherents-service/`](../code/adherents-service/).

### emprunts-service

Structure du projet :

```text
emprunts-service/
├── data/
│   └── emprunts.js      ← les données (tableau d'emprunts en mémoire)
├── routes/
│   └── emprunts.js      ← les routes des emprunts
├── package.json
└── server.js            ← point d'entrée, port 4001
```

`server.js` : même structure que adhérents-service, avec `PORT = 4001` et le montage sous `/emprunts`. Le code complet est dans le dossier [`code/emprunts-service/`](../code/emprunts-service/).

`data/emprunts.js` :

```js
// data/emprunts.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les emprunts sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Un emprunt :
// - livreId, adherentId : seulement des id, pas les objets complets.
//   Les livres sont dans livres-service, les adhérents dans adhérents-service.
// - dateEmprunt : le jour de l'emprunt. dateRetour : la date limite de retour.
// - rendu : false tant que le livre n'est pas rendu.
// - dateRetourEffectif : la vraie date de retour (null tant que le livre n'est pas rendu).
//   Elle sert à calculer l'amende si le livre est rendu en retard.

// db : un seul objet qui contient tout.
// emprunts : le tableau des emprunts. prochainId : le prochain id à donner.
const db = {
  emprunts: [
    { id: 1, livreId: 2, adherentId: 1, dateEmprunt: '2026-11-14', dateRetour: '2026-11-28', rendu: false, dateRetourEffectif: null },
    { id: 2, livreId: 1, adherentId: 2, dateEmprunt: '2026-11-20', dateRetour: '2026-12-04', rendu: true, dateRetourEffectif: '2026-12-02' }
  ],
  prochainId: 3
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/emprunts.js le récupère avec require('../data/emprunts').
module.exports = db;
```

Les données de départ sont cohérentes entre les services : l'emprunt 1 concerne le livre 2, qui est `disponible: false` dans livres-service ; l'emprunt 2 concerne le livre 1, rendu, qui est `disponible: true`.

`routes/emprunts.js` — la route POST, le cœur de l'étape (les autres routes sont dans le fichier, même style que les livres) :

```js
// POST /emprunts — créer un emprunt.
// Le client envoie { livreId, adherentId } et, s'il veut, { dateRetour }.
// async : la route attend les réponses des autres services (await + fetch).
router.post('/', async (req, res) => {
  try {
    // On récupère les deux id envoyés par le client dans le JSON.
    const { livreId, adherentId } = req.body;

    // 1. Vérifier que l'adhérent existe (appel HTTP vers adhérents-service, port 4003).
    // await : on attend la réponse avant de continuer.
    const reponseAdherent = await fetch(`${ADHERENTS_URL}/adherents/${adherentId}`);
    // reponse.ok est faux quand le service répond 404 : l'adhérent n'existe pas.
    if (!reponseAdherent.ok) {
      // 404 (Not Found) : l'adhérent demandé n'existe pas.
      return res.status(404).json({ erreur: 'Adhérent introuvable' });
    }

    // 2. Vérifier que le livre existe et est disponible (appel HTTP vers livres-service, port 4000).
    const reponseLivre = await fetch(`${LIVRES_URL}/livres/${livreId}`);
    if (!reponseLivre.ok) {
      return res.status(404).json({ erreur: 'Livre introuvable' });
    }
    // .json() : on transforme la réponse HTTP en objet JavaScript.
    const livre = await reponseLivre.json();
    if (!livre.disponible) {
      // 400 (Bad Request) : le livre existe, mais il est déjà emprunté.
      return res.status(400).json({ erreur: 'Livre indisponible' });
    }

    // 3. Créer l'emprunt.
    // dateRetour : la date limite envoyée par le client, ou dans 14 jours par défaut.
    const nouvelEmprunt = {
      id: db.prochainId++,
      livreId,
      adherentId,
      dateEmprunt: aujourdhui(),
      dateRetour: req.body.dateRetour || dans14Jours(),
      rendu: false,
      dateRetourEffectif: null
    };
    // push : on ajoute le nouvel emprunt à la fin du tableau.
    db.emprunts.push(nouvelEmprunt);

    // 4. Marquer le livre comme indisponible (appel HTTP vers livres-service).
    // PUT : on remplace le livre par la même version, avec disponible = false.
    await fetch(`${LIVRES_URL}/livres/${livreId}`, {
      method: 'PUT',
      // Content-Type: application/json : on dit au service distant qu'on envoie du JSON.
      // Sans ce header, son req.body reste vide.
      headers: { 'Content-Type': 'application/json' },
      // ...livre : on recopie tous les champs du livre, puis on change disponible.
      // JSON.stringify : on transforme l'objet JavaScript en texte JSON.
      body: JSON.stringify({ ...livre, disponible: false })
    });

    // 201 (Created) : l'emprunt vient d'être créé. On renvoie l'emprunt créé.
    res.status(201).json(nouvelEmprunt);
  } catch (err) {
    // fetch a échoué : un des services appelés ne répond pas (arrêté, mauvais port).
    // 503 (Service Unavailable) : le problème vient d'un autre service, pas de la requête.
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});
```

Et la route de retour :

```js
// PUT /emprunts/:id/retour — rendre un livre.
// On marque l'emprunt comme rendu, et on remet le livre disponible (appel HTTP vers livres-service).
router.put('/:id/retour', async (req, res) => {
  try {
    const emprunt = db.emprunts.find(e => e.id === parseInt(req.params.id));
    if (!emprunt) {
      return res.status(404).json({ erreur: 'Emprunt introuvable' });
    }
    // Un livre déjà rendu ne peut pas être rendu deux fois.
    if (emprunt.rendu) {
      return res.status(400).json({ erreur: 'Livre déjà rendu' });
    }
    // On marque l'emprunt comme rendu, avec la vraie date de retour (aujourd'hui).
    emprunt.rendu = true;
    emprunt.dateRetourEffectif = aujourdhui();

    // On remet le livre disponible (appel HTTP vers livres-service).
    // On récupère d'abord le livre, pour garder ses champs (titre, auteur).
    const reponseLivre = await fetch(`${LIVRES_URL}/livres/${emprunt.livreId}`);
    if (reponseLivre.ok) {
      const livre = await reponseLivre.json();
      await fetch(`${LIVRES_URL}/livres/${emprunt.livreId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...livre, disponible: true })
      });
    }

    // 200 (OK) : on renvoie l'emprunt rendu.
    res.json(emprunt);
  } catch (err) {
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});
```

## Comment lancer

Un terminal par service, dans cet ordre (livres et adhérents d'abord, car emprunts les appelle). Chaque terminal s'ouvre dans le dossier `bibliotheque`. Si ton terminal s'ouvre ailleurs, va d'abord dans `bibliotheque` avec `cd bibliotheque`.

**Terminal 1 — livres-service (port 4000) :**

```bash
cd livres-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4000`. Le terminal est bloqué.

**Terminal 2 — adhérents-service (port 4003) :**

Ouvre un deuxième terminal (Terminal > Nouveau terminal), puis :

```bash
cd adherents-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4003`. Le terminal est bloqué.

**Terminal 3 — emprunts-service (port 4001) :**

Ouvre un troisième terminal, puis :

```bash
cd emprunts-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4001`. Le terminal est bloqué.

## Vérification

```bash
# Adhérents
curl http://localhost:4003/adherents
curl "http://localhost:4003/adherents?abonnement=annuel"
curl http://localhost:4003/adherents/999
curl -X POST -H "Content-Type: application/json" \
  -d '{"nom":"Sara","email":"sara@example.com","abonnement":"mensuel"}' \
  http://localhost:4003/adherents
```

Attendu : la liste des 2 adhérents, le filtre ne montre que Salma, `GET /adherents/999` renvoie `404 {"erreur":"Adhérent introuvable"}`, le POST renvoie `201` avec l'adhérent créé (id 3).

```bash
# Emprunts : le livre 1 est disponible, le livre 2 ne l'est pas.
curl http://localhost:4001/emprunts
curl "http://localhost:4001/emprunts?rendu=false"
curl -X POST -H "Content-Type: application/json" \
  -d '{"livreId":1,"adherentId":1}' \
  http://localhost:4001/emprunts
curl http://localhost:4000/livres/1
curl -X POST -H "Content-Type: application/json" \
  -d '{"livreId":1,"adherentId":1}' \
  http://localhost:4001/emprunts
curl -X PUT http://localhost:4001/emprunts/3/retour
curl http://localhost:4000/livres/1
curl -X DELETE http://localhost:4001/emprunts/3
```

Attendu :

1. `POST /emprunts` (livre 1) renvoie `201` avec l'emprunt créé (id 3).
2. `GET /livres/1` montre `"disponible":false` : le livre est devenu indisponible.
3. Le deuxième `POST /emprunts` pour le même livre renvoie `400 {"erreur":"Livre indisponible"}`.
4. `PUT /emprunts/3/retour` renvoie `200` avec `"rendu":true`.
5. `GET /livres/1` montre `"disponible":true` : le livre est de nouveau disponible.
6. `DELETE /emprunts/3` renvoie `204` (corps vide).

Et les erreurs :

```bash
curl -X POST -H "Content-Type: application/json" -d '{"livreId":999,"adherentId":1}' http://localhost:4001/emprunts
curl -X POST -H "Content-Type: application/json" -d '{"livreId":3,"adherentId":999}' http://localhost:4001/emprunts
curl -X PUT http://localhost:4001/emprunts/3/retour
```

Attendu : `404 {"erreur":"Livre introuvable"}`, `404 {"erreur":"Adhérent introuvable"}`, et un deuxième retour du même emprunt renvoie `400 {"erreur":"Livre déjà rendu"}`.

## Erreurs fréquentes

- Appeler un service arrêté : `fetch` échoue, la route renvoie `503 {"erreur":"Service indisponible"}`. Vérifier que les trois services tournent.
- Se tromper de port : livres = 4000, emprunts = 4001, adhérents = 4003.
- Oublier `await` devant `fetch` : la réponse arrive après, le code continue trop tôt.
- Oublier le header `Content-Type: application/json` sur un PUT : le service distant reçoit un `req.body` vide.
- Oublier `try / catch` autour des `fetch` : si le service appelé est arrêté, la route plante au lieu de renvoyer 503.
- `...livre` oublié dans le PUT : le livre est remplacé par `{ "disponible": false }` seul, titre et auteur deviennent vides.

## À retenir

- Un service ne lit jamais les données d'un autre service. Il l'appelle en HTTP.
- Chaque service possède ses propres données : livres-service possède les livres, emprunts-service possède les emprunts, adhérents-service possède les adhérents.
- Un emprunt ne contient que des `id` (`adherentId`, `livreId`), pas les objets complets.
- Créer un emprunt, c'est 4 étapes : vérifier l'adhérent, vérifier le livre, créer l'emprunt, marquer le livre indisponible.
- Rendre un livre, c'est l'inverse : marquer l'emprunt comme rendu (avec la vraie date de retour), et remettre le livre disponible.
