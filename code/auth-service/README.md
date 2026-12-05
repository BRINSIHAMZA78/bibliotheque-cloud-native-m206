# Auth-service (port 4002)

C'est l'étape 3 : il gère les comptes, la connexion et les tokens JWT. Le mot de passe est haché avec bcrypt, jamais stocké en clair.

## Commandes

Construire depuis zéro (dans ce dossier) :

```bash
npm init -y
npm install express@4.21.2 jsonwebtoken@9.0.2 bcryptjs@2.4.3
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
| POST | /auth/inscription | Crée un compte |
| POST | /auth/connexion | Se connecte, renvoie un token JWT |
| GET | /auth/verifier | Vérifie un token |
| GET | /auth/moi | Mon profil (token exigé) |
| GET | /auth/comptes | Tous les comptes (admin seulement) |

## Tester

```bash
curl -X POST http://localhost:4002/auth/inscription -H "Content-Type: application/json" -d '{"nom":"Test","email":"test@test.com","motDePasse":"secret123","role":"admin"}'
curl -X POST http://localhost:4002/auth/connexion -H "Content-Type: application/json" -d '{"email":"test@test.com","motDePasse":"secret123"}'
```

La connexion renvoie un token. On l'envoie ensuite dans le header : `Authorization: Bearer <token>`.
