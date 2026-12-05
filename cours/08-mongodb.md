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

## Le plan, étape par étape (à venir)

Quand l'étape arrive, on fera les phases suivantes, **un service à la fois** (on commence par livres-service, puis on répète pour les autres). Ne pas appliquer maintenant.

### Phase 1 — Vérifier que MongoDB tourne

MongoDB est déjà installé (voir le mode opératoire). Avant de coder, on vérifie qu'il répond :

```bash
mongosh
```

- Ce que fait la commande : `mongosh` ouvre le terminal de MongoDB et se connecte à la base.
- Ce que tu dois voir : une ligne `test>` (c'est l'invite de MongoDB, elle attend tes commandes). Tape `exit` pour sortir.

Si `mongosh` répond qu'il ne peut pas se connecter, MongoDB n'est pas démarré : démarre-le (voir le mode opératoire), puis réessaie.

### Phase 2 — Installer Mongoose dans le service

Dans le dossier du service (par exemple `livres-service`), on installe la librairie Mongoose, qui parle à MongoDB depuis Node.js :

```bash
npm install mongoose
```

- Ce que fait la commande : elle télécharge Mongoose et l'installe dans `node_modules/`.
- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages`. Vérifie avec `ls` : `node_modules` doit être là.

On répète cette commande dans chaque dossier de service, un par un.

### Phase 3 — Créer le modèle

On crée un fichier pour le modèle (par exemple `models/Livre.js` dans `livres-service`). Le modèle décrit la forme d'un livre dans la base (voir l'exemple ci-dessus). C'est lui qui remplace le tableau en mémoire de `data/livres.js`.

### Phase 4 — Connecter le service à sa base

On crée la fonction de connexion (voir l'exemple ci-dessus) et on l'appelle dans `server.js`, **avant** `app.listen` : le service se connecte à sa propre base au démarrage, puis il écoute les appels.

- Ce qu'on doit voir au lancement : `MongoDB connecté : livres_db` puis `Serveur démarré : http://localhost:4000`.

### Phase 5 — Remplacer les lectures et les écritures

Dans les routes, on remplace les opérations sur le tableau par des opérations sur la base :

| Avant (tableau en mémoire) | Après (MongoDB + Mongoose) |
| --- | --- |
| `db.livres` (tout le tableau) | `Livre.find()` (tous les livres de la base) |
| `db.livres.find(l => l.id === id)` | `Livre.findById(id)` |
| `db.livres.push(nouveauLivre)` | `new Livre(donnees).save()` |
| `livre.titre = ...` (modifier en mémoire) | `livre.titre = ...; await livre.save()` |
| `db.livres.splice(index, 1)` | `Livre.findByIdAndDelete(id)` |

Chaque lecture et écriture devient `async/await` : on attend la base avant de répondre au client.

### Phase 6 — Tester la persistance

Le test qui prouve que ça marche :

1. Ajouter un livre (`POST /livres`).
2. Arrêter le serveur (`Ctrl+C`).
3. Le relancer (`node server.js`).
4. Lister les livres (`GET /livres`).

- Ce qu'on doit voir : le livre ajouté est toujours là. Avant MongoDB, il disparaissait à chaque redémarrage.

### Phase 7 — Répéter pour chaque service

On refait les phases 2 à 6 pour chaque service, **une base par service** (voir le tableau en haut de la fiche). On ne passe au service suivant que quand le précédent est testé.

## Commandes (à faire chez soi, avec connexion, quand l'étape arrive)

On installe Mongoose **dans chaque dossier de service**, un par un. Exemple pour livres-service :

**Étape 1 — Va dans le dossier du service :**

```bash
cd livres-service
```

- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `livres-service`.

**Étape 2 — Installe Mongoose :**

```bash
npm install mongoose
```

- Ce que fait la commande : elle télécharge Mongoose et l'installe dans `node_modules/`.
- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages`. Vérifie avec `ls` : `node_modules` doit être là.

On répète ces deux étapes pour chaque service (`emprunts-service`, `adherents-service`, `auth-service`, `paiement-service`, `notification-service`), en revenant dans `bibliotheque` avec `cd ..` entre chaque service.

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
