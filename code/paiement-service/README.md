# Paiement-service (port 4004)

C'est l'étape 4 : il gère les amendes de retard et les paiements. Une amende = 5 MAD par jour de retard.

## Commandes

Construire depuis zéro (dans ce dossier) :

```bash
npm init -y
npm install express@4.21.2
```

Si tu as cloné le dépôt fini :

```bash
npm install
```

Lancer :

```bash
node server.js
```

## Routes

| Méthode | URL | Ce que ça fait |
| --- | --- | --- |
| GET | /paiement/amendes | Liste toutes les amendes |
| GET | /paiement/amendes/:id | Une amende |
| POST | /paiement/amendes | Crée une amende (empruntId) |
| GET | /paiement/paiements | Liste tous les paiements |
| GET | /paiement/paiements/:id | Un paiement |
| POST | /paiement/paiements | Paie une amende (amendeId + montant) |

## Tester

```bash
curl http://localhost:4004/paiement/amendes
curl -X POST http://localhost:4004/paiement/amendes -H "Content-Type: application/json" -d '{"empruntId":1}'
```
