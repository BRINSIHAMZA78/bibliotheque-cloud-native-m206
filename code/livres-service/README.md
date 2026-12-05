# Livres-service (port 4000)

C'est l'étape 1 : le catalogue des livres, découpé du monolithe. Il ne fait que ça, avec ses propres données, en mémoire.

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
curl http://localhost:4000/livres
curl http://localhost:4000/livres/1
```

> En vrai, le client passe par la gateway (port 3000) : `curl http://localhost:3000/livres`.
