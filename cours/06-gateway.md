# Étape 5 : gateway

> Statut : **architecture cible.** Le plan et le code d'exemple sont définis, l'étape n'est pas encore construite ni testée en séance.

## Objectif

Créer la **gateway, port 3000** : une seule porte d'entrée pour toute l'application. Le client ne parle qu'à la gateway, c'est elle qui route chaque appel vers le bon service.

## Ce qu'on construit

Aujourd'hui, le client doit connaître tous les ports : 4000 pour les livres, 4001 pour les emprunts, 4002 pour l'auth, 4003 pour les adhérents, 4004 pour les paiements. C'est fragile : si un port change, tous les clients cassent.

Avec la gateway, le client ne connaît qu'un seul port : **3000**. La gateway fait suivre l'appel au bon service, puis renvoie la réponse au client.

```text
Client ──> gateway (3000) ──> livres-service (4000)
                         ──> emprunts-service (4001)
                         ──> auth-service (4002)
                         ──> adherents-service (4003)
                         ──> paiement-service (4004)
```

## Table de routage

| Chemin sur la gateway | Service | Port |
| --- | --- | --- |
| `/livres` | livres-service | 4000 |
| `/emprunts` | emprunts-service | 4001 |
| `/auth` | auth-service | 4002 |
| `/adherents` | adhérents-service | 4003 |
| `/paiements` | paiement-service | 4004 |

Exemple : `GET http://localhost:3000/livres` → la gateway appelle `GET http://localhost:4000/livres` et renvoie la réponse.

## Code d'exemple (architecture cible, à construire en séance)

Une gateway simple, sans librairie supplémentaire (avec `fetch`, intégré à Node.js 22+) :

```js
// Gateway — point d'entrée unique de l'application (port 3000).
// Elle route chaque appel vers le bon service, puis renvoie la réponse au client.
// Elle ne fait pas de métier : elle ne décide rien, elle fait suivre.

const express = require('express');
const app = express();
const PORT = 3000;

// express.json() : pour lire le JSON envoyé par le client, avant de le faire suivre.
app.use(express.json());

// Table de routage : chemin -> adresse du service.
// Pour ajouter un service, on ajoute une ligne ici.
const routes = {
  '/livres': 'http://localhost:4000',
  '/emprunts': 'http://localhost:4001',
  '/auth': 'http://localhost:4002',
  '/adherents': 'http://localhost:4003',
  '/paiements': 'http://localhost:4004'
};

// Pour chaque chemin, on fait suivre l'appel au bon service.
// Object.entries : on parcourt la table, une ligne à la fois.
for (const [chemin, adresse] of Object.entries(routes)) {
  app.use(chemin, async (req, res) => {
    // req.originalUrl : l'URL complète demandée par le client (par exemple /livres/2).
    const url = adresse + req.originalUrl;
    const reponse = await fetch(url, {
      // On garde la même méthode que le client (GET, POST, PUT, DELETE).
      method: req.method,
      headers: { 'Content-Type': 'application/json' },
      // GET et DELETE n'ont pas de corps à envoyer : body reste undefined.
      // Pour POST et PUT, on fait suivre le JSON reçu.
      body: ['GET', 'DELETE'].includes(req.method) ? undefined : JSON.stringify(req.body)
    });
    const donnees = await reponse.json();
    // On renvoie au client le même code de statut que le service.
    res.status(reponse.status).json(donnees);
  });
}

app.listen(PORT, () => {
  console.log(`Gateway démarrée : http://localhost:${PORT}`);
});
```

## Vérification (à faire en séance)

1. Démarrer tous les services (4000 à 4004) puis la gateway (3000).
2. `GET http://localhost:3000/livres` : la liste des livres s'affiche, sans jamais appeler le port 4000 directement.
3. `POST http://localhost:3000/livres` : le livre est créé (via la gateway).
4. Arrêter livres-service : `GET http://localhost:3000/livres` doit échouer proprement, pas planter la gateway.

## Erreurs fréquentes

- Oublier de démarrer un service : la gateway renvoie une erreur, c'est normal, le service est absent.
- Mettre de la logique métier dans la gateway : elle route, elle ne décide rien (pas de calcul d'amende, pas de vérification de disponibilité).
- Appeler les services directement en contournant la gateway : en production, seuls les ports de la gateway sont exposés, les autres sont internes.

## À retenir

- La gateway est le seul point d'entrée. Le client connaît un seul port : 3000.
- Elle route, elle ne fait pas de métier.
- Si un service change de port, on change une ligne dans la gateway, pas tous les clients.
