# Étape 4 : paiement

> Statut : **architecture cible.** Le plan et le code d'exemple sont définis, l'étape n'est pas encore construite ni testée en séance.

## Objectif

Créer **paiement-service (port 4004)** : gérer les amendes de retard et les abonnements de la bibliothèque.

## Ce qu'on construit

### paiement-service (port 4004)

Ses données : les paiements. Chaque paiement est lié à un adhérent, et parfois à un emprunt (pour une amende).

Un paiement :

```json
{
  "id": 1,
  "adherentId": 1,
  "empruntId": 3,
  "motif": "amende",
  "montant": 25,
  "statut": "en_attente",
  "dateCreation": "2026-11-14"
}
```

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/paiements` | Lister tous les paiements |
| GET | `/paiements/:id` | Afficher un paiement |
| GET | `/paiements/adherent/:adherentId` | Lister les paiements d'un adhérent |
| POST | `/paiements` | Créer un paiement |
| PUT | `/paiements/:id` | Marquer un paiement comme payé |

### Les deux motifs

| Motif | Quand | Exemple |
| --- | --- | --- |
| `amende` | Un livre est rendu en retard | 5 MAD par jour de retard (exemple) |
| `abonnement` | Un adhérent paie son abonnement | Mensuel ou annuel |

Pour un abonnement, le paiement contient aussi un champ `type` (`mensuel` ou `annuel`) et une `dateFin`.

## Qui appelle paiement ?

C'est **emprunts-service** qui déclenche la création d'une amende : quand un livre est rendu en retard, il appelle paiement-service en HTTP (POST `/paiements`) avec le montant calculé.

```text
emprunts-service (4001)  ── POST /paiements ──>  paiement-service (4004)
```

Code d'exemple (architecture cible, à construire en séance) :

```js
// Dans emprunts-service, au retour d'un livre en retard.
// C'est emprunts-service qui décide qu'il y a une amende, paiement-service l'enregistre.
const joursDeRetard = 5; // calculé à partir des dates
const montant = joursDeRetard * 5; // 5 MAD par jour de retard (exemple)

// On crée le paiement par un appel HTTP vers paiement-service (port 4004).
await fetch('http://localhost:4004/paiements', {
  method: 'POST',
  // Content-Type: application/json : on envoie du JSON, sinon req.body reste vide côté paiement-service.
  headers: { 'Content-Type': 'application/json' },
  // JSON.stringify : on transforme l'objet JavaScript en texte JSON.
  body: JSON.stringify({
    adherentId: emprunt.adherentId,
    empruntId: emprunt.id,
    motif: 'amende',
    montant,
    // Le paiement commence toujours en "en_attente", jamais directement "paye".
    statut: 'en_attente'
  })
});
```

## Vérification (à faire en séance)

1. Créer un paiement (POST `/paiements` sur 4004) : `201`.
2. Lister les paiements d'un adhérent (GET `/paiements/adherent/1`).
3. Marquer un paiement comme payé (PUT `/paiements/1` avec `{ "statut": "paye" }`).
4. Rendre un livre en retard via emprunts-service : une amende doit apparaître dans paiement-service.
5. Créer un paiement avec un montant négatif ou sans `adherentId` : refusé avec `400`.

## Erreurs fréquentes

- Créer l'amende dans emprunts-service au lieu de paiement-service : chaque service garde sa responsabilité.
- Oublier de vérifier que l'adhérent existe avant de créer le paiement (appel HTTP vers adhérents-service).
- Laisser une amende sans `statut` : un paiement est toujours `en_attente` ou `paye`, jamais entre les deux.

## À retenir

- Paiement ne connaît ni les livres ni les emprunts en détail : il reçoit des `id` et un montant.
- C'est emprunts-service qui décide qu'il y a une amende, paiement-service qui l'enregistre.
- Un paiement a toujours un motif (`amende` ou `abonnement`) et un statut (`en_attente` ou `paye`).
