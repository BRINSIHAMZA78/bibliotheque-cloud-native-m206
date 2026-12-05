# Notification-service (port 4005)

C'est l'étape 5 : il gère les rappels de retour. Il regarde les emprunts en retard et prépare les rappels.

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
| GET | /notifications/rappels | Les rappels à envoyer |
| GET | /notifications/rappels/envoyes | Les rappels déjà envoyés |
| POST | /notifications/rappels | Envoie un rappel |

## Tester

```bash
curl http://localhost:4005/notifications/rappels
```
