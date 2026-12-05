# Monolithe — livres (port 3000)

C'est l'étape 0 : toute l'application dans un seul serveur. Il gère le catalogue des livres, en mémoire.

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
| GET | /livres | Liste tous les livres |
| GET | /livres/:id | Un livre |
| POST | /livres | Ajoute un livre |
| PUT | /livres/:id | Remplace un livre |
| DELETE | /livres/:id | Supprime un livre |

## Tester

```bash
curl http://localhost:3000/livres
curl http://localhost:3000/livres/1
```

> À tester seul : il utilise le port 3000, comme la gateway. On ne les lance pas en même temps.
