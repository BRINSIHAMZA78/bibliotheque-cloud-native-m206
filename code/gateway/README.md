# Gateway (port 3000)

C'est l'étape 6 : la porte d'entrée unique de l'application. Le client ne parle qu'à elle : c'est elle qui route chaque appel vers le bon service, et qui vérifie le token JWT avant de faire suivre.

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

Lancer (en dernier, après les services) :

```bash
node server.js
```

## Routes

Elle ne fait pas de métier, elle route :

| Chemin | Vers le service |
| --- | --- |
| /livres | livres-service (4000) |
| /emprunts | emprunts-service (4001) |
| /auth | auth-service (4002) |
| /adherents | adherents-service (4003) |
| /paiement | paiement-service (4004) |
| /notifications | notification-service (4005) |

Règles : `/auth` est public. `GET /livres` est public. Tout le reste exige un token dans le header `Authorization: Bearer <token>`.

## Tester

```bash
curl http://localhost:3000/
curl http://localhost:3000/livres
```
