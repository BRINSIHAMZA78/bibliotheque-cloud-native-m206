# Étape 7 : MongoDB, une base par service

> **Étape à venir — reportée après le découpage.**
>
> Décision prise en cours : on découpe d'abord les services avec des données en mémoire. MongoDB arrive ensuite, un service à la fois. Cette page décrit ce qui va changer, elle n'est pas à appliquer maintenant.

## Objectif

Remplacer les tableaux en mémoire par une vraie base MongoDB. **Une base par service**, jamais une base partagée.

| Service | Base MongoDB |
| --- | --- |
| livres-service | `livres_db` |
| emprunts-service | `emprunts_db` |
| auth-service | `auth_db` |
| adhérents-service | `adherents_db` |
| paiement-service | `paiements_db` |
| notification-service | `notifications_db` |

## Ce qui va changer

1. Le fichier `data/livres.js` disparaît. Il est remplacé par un modèle Mongoose.
2. Chaque service se connecte à sa propre base au démarrage.
3. Les routes deviennent `async/await` : chaque lecture et écriture attend la base.

Exemple de modèle (architecture cible, à construire quand l'étape arrive) :

```js
// Modèle Mongoose : il décrit un livre dans la base MongoDB.
// Il remplace le tableau en mémoire de data/livres.js.
const mongoose = require('mongoose');

// Schema : la forme d'un livre. required : le champ est obligatoire.
// default : la valeur si le client n'en envoie pas.
const livreSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  auteur: { type: String, required: true },
  disponible: { type: Boolean, default: true }
});

// model : on crée le modèle 'Livre' à partir du schéma.
// C'est lui qui lira et écrira dans la collection des livres.
module.exports = mongoose.model('Livre', livreSchema);
```

Et la connexion, dans chaque service :

```js
const mongoose = require('mongoose');

// Fonction de connexion à MongoDB, appelée au démarrage du service.
// Chaque service se connecte à SA propre base (ici livres_db).
async function connecterDB() {
  // await : on attend que la connexion soit établie avant de continuer.
  await mongoose.connect('mongodb://localhost:27017/livres_db');
  console.log('MongoDB connecté : livres_db');
}

// module.exports : on partage la fonction avec server.js.
module.exports = connecterDB;
```

## Commandes (à faire chez soi, avec connexion, quand l'étape arrive)

```bash
npm install mongoose
```

## Vérification (à faire quand l'étape arrive)

Le test qui prouve que ça marche : ajouter un livre, arrêter le serveur (Ctrl+C), le relancer, puis GET `/livres`. Le livre doit toujours être là. Avant MongoDB, il disparaissait.

Autre vérification : les `id` ne sont plus des nombres (1, 2, 3). MongoDB génère ses propres identifiants (`_id`). Il faut les copier depuis le JSON pour tester `GET /livres/:id`.

## Erreurs fréquentes (à prévoir)

- MongoDB non démarré : le serveur ne se connecte pas. Vérifier que le service MongoDB tourne.
- Un `id` mal formé (pas un ObjectId Mongo) : Mongoose renvoie une erreur 500. On ajoutera une gestion d'erreur propre.
- Deux services sur la même base : interdit. Une base par service, sinon on recrée un monolithe de données.

## À retenir

- Une base par service, jamais de base partagée.
- MongoDB après le découpage, pas avant : on découpe d'abord, on persiste ensuite.
- Les données survivent au redémarrage du serveur.
