# Emprunts-service (port 4001)

C'est l'étape 2 : il gère les emprunts et les retours. Quand on emprunte, il vérifie que le livre existe et qu'il est disponible, puis il le marque indisponible.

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
| GET | /emprunts | Liste tous les emprunts |
| GET | /emprunts/:id | Un emprunt |
| POST | /emprunts | Crée un emprunt (livreId + adherentId) |
| PUT | /emprunts/:id | Modifie un emprunt |
| PUT | /emprunts/:id/retour | Rend un livre |
| DELETE | /emprunts/:id | Supprime un emprunt |

## Tester

```bash
curl http://localhost:4001/emprunts
curl -X POST http://localhost:4001/emprunts -H "Content-Type: application/json" -d '{"livreId":1,"adherentId":1}'
```
