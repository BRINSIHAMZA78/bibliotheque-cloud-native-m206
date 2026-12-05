# Adhérents-service (port 4003)

C'est l'étape 2 : il gère les adhérents de la bibliothèque (inscription, profils), avec ses propres données, en mémoire.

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
| GET | /adherents | Liste tous les adhérents |
| GET | /adherents/:id | Un adhérent |
| POST | /adherents | Ajoute un adhérent |
| PUT | /adherents/:id | Remplace un adhérent |
| DELETE | /adherents/:id | Supprime un adhérent |

## Tester

```bash
curl http://localhost:4003/adherents
curl http://localhost:4003/adherents/1
```
