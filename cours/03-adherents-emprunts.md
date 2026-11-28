# Étape 2 : adhérents et emprunts

> Statut : **architecture cible.** Le plan et le code d'exemple sont définis, l'étape n'est pas encore construite ni testée en séance.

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
  "dateInscription": "2026-11-14"
}
```

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/adherents` | Lister tous les adhérents |
| GET | `/adherents/:id` | Afficher un adhérent |
| POST | `/adherents` | Inscrire un adhérent |
| PUT | `/adherents/:id` | Modifier un adhérent |
| DELETE | `/adherents/:id` | Supprimer un adhérent |

### emprunts-service (port 4001)

Il gère les emprunts et les retours. Ses données : les emprunts. Il ne possède ni les livres, ni les adhérents — il connaît seulement leurs `id`.

Un emprunt :

```json
{
  "id": 1,
  "adherentId": 1,
  "livreId": 2,
  "dateEmprunt": "2026-11-14",
  "dateRetour": null,
  "rendu": false
}
```

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/emprunts` | Lister tous les emprunts |
| GET | `/emprunts/:id` | Afficher un emprunt |
| POST | `/emprunts` | Créer un emprunt |
| PUT | `/emprunts/:id/retour` | Marquer un emprunt comme rendu |

## Comment emprunts appelle livres en HTTP

Pour créer un emprunt, le service doit vérifier deux choses : l'adhérent existe, et le livre est disponible. Il ne va pas lire les tableaux des autres services. Il les **appelle en HTTP**.

Code d'exemple (architecture cible, à construire en séance) :

```js
// POST /emprunts — créer un emprunt
router.post('/', async (req, res) => {
  const { adherentId, livreId } = req.body;

  // 1. Vérifier que l'adhérent existe (appel HTTP vers adhérents-service)
  const reponseAdherent = await fetch(`http://localhost:4003/adherents/${adherentId}`);
  if (!reponseAdherent.ok) {
    return res.status(400).json({ erreur: 'Adhérent introuvable' });
  }

  // 2. Vérifier que le livre existe et est disponible (appel HTTP vers livres-service)
  const reponseLivre = await fetch(`http://localhost:4000/livres/${livreId}`);
  if (!reponseLivre.ok) {
    return res.status(400).json({ erreur: 'Livre introuvable' });
  }
  const livre = await reponseLivre.json();
  if (!livre.disponible) {
    return res.status(400).json({ erreur: 'Livre indisponible' });
  }

  // 3. Créer l'emprunt
  const nouvelEmprunt = {
    id: db.prochainId++,
    adherentId,
    livreId,
    dateEmprunt: new Date().toISOString().slice(0, 10),
    dateRetour: null,
    rendu: false
  };
  db.emprunts.push(nouvelEmprunt);

  // 4. Marquer le livre comme indisponible (appel HTTP vers livres-service)
  await fetch(`http://localhost:4000/livres/${livreId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...livre, disponible: false })
  });

  res.status(201).json(nouvelEmprunt);
});
```

`fetch` est intégré à Node.js 22+, aucune librairie à installer.

## Vérification (à faire en séance)

1. Démarrer les trois services : livres (4000), adhérents (4003), emprunts (4001).
2. Créer un adhérent (POST `/adherents` sur 4003).
3. Créer un emprunt (POST `/emprunts` sur 4001) : il doit réussir, et le livre doit devenir indisponible (GET `/livres/:id` sur 4000).
4. Créer un deuxième emprunt pour le même livre : il doit échouer avec `400 { "erreur": "Livre indisponible" }`.
5. Marquer l'emprunt comme rendu (PUT `/emprunts/:id/retour`) : le livre redevient disponible.

## Erreurs fréquentes

- Appeler un service arrêté : `fetch` échoue. Vérifier que les trois services tournent.
- Se tromper de port : livres = 4000, emprunts = 4001, adhérents = 4003.
- Oublier `await` devant `fetch` : la réponse arrive après, le code continue trop tôt.
- Oublier le header `Content-Type: application/json` sur un PUT : le service distant reçoit un `req.body` vide.

## À retenir

- Un service ne lit jamais les données d'un autre service. Il l'appelle en HTTP.
- Chaque service possède ses propres données : livres-service possède les livres, emprunts-service possède les emprunts.
- Un emprunt ne contient que des `id` (`adherentId`, `livreId`), pas les objets complets.
