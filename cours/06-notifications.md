# Étape 5 : notifications

> Statut : **fait, testé.** Le service des rappels de retour, construit et vérifié avec curl.

## Objectif

Créer **notification-service (port 4005)** : lister les emprunts en retard et enregistrer les rappels envoyés aux adhérents.

## Ce qu'on construit

### notification-service (port 4005)

Ses données : les rappels envoyés. Il ne possède pas les emprunts — il les lit par un appel HTTP vers emprunts-service (port 4001).

Un rappel envoyé :

```json
{
  "id": 1,
  "empruntId": 1,
  "message": "Rappel : pensez à rendre votre livre à la bibliothèque.",
  "dateEnvoi": "2026-12-05",
  "envoye": true
}
```

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/notifications/rappels` | Lister les emprunts en retard |
| GET | `/notifications/rappels/envoyes` | Lister les rappels déjà envoyés |
| POST | `/notifications/rappels` | Envoyer (enregistrer) un rappel |

### Comment on trouve les emprunts en retard

Un emprunt est en retard quand **deux conditions** sont vraies en même temps :

1. il n'est **pas rendu** (`rendu === false`) ;
2. sa **date limite est dépassée** (`dateRetour < aujourd'hui`).

```text
notification-service (4005) ── GET /emprunts ──> emprunts-service (4001)
```

Dans ce cours, « envoyer » un rappel veut dire : **l'enregistrer et l'afficher dans le terminal** (`console.log`). Un vrai envoi (email, SMS) viendra plus tard — l'enregistrement et le calcul du retard, eux, sont déjà les bons.

## Commandes

À faire chez soi, avec connexion (pas d'internet en salle).

**Étape 1 — Retourne dans le dossier du projet :**

```bash
cd ..
```

- Ce que fait la commande : `cd ..` remonte d'un dossier. Tu étais dans `paiement-service`, tu reviens dans `bibliotheque`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque`.

**Étape 2 — Crée le dossier du service :**

```bash
mkdir notification-service
```

- Ce que fait la commande : elle crée un dossier qui s'appelle `notification-service`, à côté des autres.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `notification-service` dans la liste.

**Étape 3 — Entre dans ce dossier :**

```bash
cd notification-service
```

- Ce que fait la commande : elle entre dans le dossier `notification-service`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `notification-service`.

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

Dans VS Code, crée `server.js` (à la racine), `data/rappels.js` (dans `data`) et `routes/notifications.js` (dans `routes`). Ou, dans le terminal :

```bash
touch server.js data/rappels.js routes/notifications.js
```

Ensuite, copie le code de la section ci-dessous dans chaque fichier.

**Étape 8 — Lance le service pour vérifier :**

```bash
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4005`. Arrête-le avec `Ctrl+C`.

## Code

Structure du projet :

```text
notification-service/
├── data/
│   └── rappels.js       ← les données (tableau des rappels envoyés, en mémoire)
├── routes/
│   └── notifications.js ← les routes des rappels
├── package.json
└── server.js            ← point d'entrée, port 4005
```

`server.js` : même structure que les autres services, avec `PORT = 4005` et le montage sous `/notifications`. Le code complet est dans le dossier [`code/notification-service/`](../code/notification-service/).

`data/rappels.js` :

```js
// data/rappels.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les rappels envoyés sont dans un tableau.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Un rappel :
// - empruntId : l'emprunt concerné (l'emprunt est dans emprunts-service, on ne garde que son id).
// - message : le texte du rappel.
// - dateEnvoi : la date d'envoi du rappel.
// - envoye : true, le rappel a été envoyé.

// db : un seul objet qui contient tout.
// rappels : le tableau des rappels envoyés. prochainId : le prochain id à donner.
const db = {
  rappels: [],
  prochainId: 1
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/notifications.js le récupère avec require('../data/rappels').
module.exports = db;
```

`routes/notifications.js` :

```js
// routes/notifications.js — les routes de l'API notifications.
// Rappels de retour : on liste les emprunts en retard, et on enregistre les rappels envoyés.

// require : on importe Express.
const express = require('express');
// Router : un mini-serveur qui regroupe les routes des notifications.
// server.js le monte sous /notifications.
const router = express.Router();
// On importe les données partagées (le tableau des rappels envoyés).
const db = require('../data/rappels');

// Adresse du service qu'on appelle en HTTP.
// Un service ne lit jamais les données d'un autre : il l'appelle.
const EMPRUNTS_URL = 'http://localhost:4001';

// Fonction utilitaire : la date du jour au format "2026-12-05".
// toISOString() donne "2026-12-05T08:30:00.000Z", slice(0, 10) garde les 10 premiers caractères.
function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

// GET /notifications/rappels — lister les emprunts en retard.
// On lit tous les emprunts (appel HTTP vers emprunts-service, port 4001),
// puis on garde ceux qui ne sont pas rendus et dont la date limite est dépassée.
// async : la route attend la réponse d'emprunts-service (await + fetch).
router.get('/rappels', async (req, res) => {
  try {
    // 1. Récupérer tous les emprunts.
    const reponse = await fetch(`${EMPRUNTS_URL}/emprunts`);
    if (!reponse.ok) {
      return res.status(503).json({ erreur: 'Service emprunts indisponible' });
    }
    // .json() : on transforme la réponse HTTP en objet JavaScript.
    const emprunts = await reponse.json();

    // 2. Garder les emprunts en retard : pas rendus, et date limite dépassée.
    // filter : on garde seulement les emprunts qui respectent la condition.
    const enRetard = emprunts.filter(e => !e.rendu && e.dateRetour < aujourdhui());

    // 3. Pour chaque emprunt en retard, on calcule le nombre de jours de retard.
    // map : on transforme chaque emprunt en un rappel (un nouvel objet).
    // Les dates sont au format "2026-11-28" : on peut les comparer comme des textes.
    const rappels = enRetard.map(e => {
      const joursRetard = Math.round((new Date(aujourdhui()) - new Date(e.dateRetour)) / (24 * 60 * 60 * 1000));
      return {
        empruntId: e.id,
        adherentId: e.adherentId,
        livreId: e.livreId,
        dateRetour: e.dateRetour,
        joursRetard
      };
    });

    // 200 (OK) : on renvoie la liste des emprunts en retard.
    res.json(rappels);
  } catch (err) {
    // fetch a échoué : emprunts-service ne répond pas (arrêté, mauvais port).
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});

// GET /notifications/rappels/envoyes — lister les rappels déjà envoyés.
router.get('/rappels/envoyes', (req, res) => {
  res.json(db.rappels);
});

// POST /notifications/rappels — envoyer (enregistrer) un rappel.
// Le client envoie { empruntId } et, s'il veut, { message }.
// Dans ce cours, "envoyer" veut dire : enregistrer le rappel et l'afficher dans le terminal.
// Un vrai envoi (email, SMS) viendra plus tard.
router.post('/rappels', (req, res) => {
  const { empruntId, message } = req.body;
  const nouveauRappel = {
    id: db.prochainId++,
    empruntId,
    // message || '...' : si aucun message n'est envoyé, on utilise le message par défaut.
    message: message || 'Rappel : pensez à rendre votre livre à la bibliothèque.',
    dateEnvoi: aujourdhui(),
    envoye: true
  };
  db.rappels.push(nouveauRappel);
  // console.log : on affiche le rappel dans le terminal, comme preuve qu'il est "envoyé".
  console.log(`Rappel envoyé pour l'emprunt ${nouveauRappel.empruntId} : ${nouveauRappel.message}`);
  // 201 (Created) : le rappel vient d'être créé. On le renvoie.
  res.status(201).json(nouveauRappel);
});

// module.exports : on partage le router avec server.js.
module.exports = router;
```

## Comment lancer

Un terminal par service. Emprunts-service doit tourner, car notification-service l'appelle. Chaque terminal s'ouvre dans le dossier `bibliotheque`.

**Terminal 1 — emprunts-service (port 4001) :**

```bash
cd emprunts-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4001`. Le terminal est bloqué.

**Terminal 2 — notification-service (port 4005) :**

Ouvre un deuxième terminal (Terminal > Nouveau terminal), puis :

```bash
cd notification-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4005`. Le terminal est bloqué.

## Vérification

L'emprunt 1 des données de départ est en retard : date limite 2026-11-28, non rendu.

```bash
# Emprunts en retard
curl http://localhost:4005/notifications/rappels

# Envoyer un rappel
curl -X POST -H "Content-Type: application/json" \
  -d '{"empruntId":1,"message":"Pensez à rendre votre livre."}' \
  http://localhost:4005/notifications/rappels

# Rappels envoyés
curl http://localhost:4005/notifications/rappels/envoyes
```

Attendu :

1. `GET /notifications/rappels` renvoie `[{"empruntId":1,"adherentId":1,"livreId":2,"dateRetour":"2026-11-28","joursRetard":7}]` (le nombre de jours dépend de la date du test).
2. `POST /notifications/rappels` renvoie `201` avec le rappel créé, et le terminal du service affiche `Rappel envoyé pour l'emprunt 1 : Pensez à rendre votre livre.`
3. `GET /notifications/rappels/envoyes` montre le rappel envoyé.

## Erreurs fréquentes

- Appeler un service arrêté : `fetch` échoue, la route renvoie `503 {"erreur":"Service indisponible"}`. Vérifier qu'emprunts-service tourne.
- Comparer les dates comme des nombres : les dates sont des textes `"2026-11-28"`. Le format `AAAA-MM-JJ` se compare comme du texte (année, puis mois, puis jour) — ça marche, mais seulement avec ce format.
- Oublier une des deux conditions du retard : un emprunt rendu en retard n'est plus « en retard » (il est rendu), et un emprunt non rendu mais dans les délais n'est pas en retard non plus.

## À retenir

- Notification ne possède pas les emprunts : il les lit par un appel HTTP, puis il filtre.
- Un emprunt est en retard quand il n'est pas rendu ET que sa date limite est dépassée.
- « Envoyer » un rappel, ici, c'est l'enregistrer et l'afficher dans le terminal. Le vrai envoi (email, SMS) est une étape future.
- `filter` garde les éléments qui respectent une condition, `map` transforme chaque élément en un nouvel objet.
