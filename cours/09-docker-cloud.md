# Étape 8 : Docker et cloud

> **Étape à venir.**
>
> Cette page décrit le plan de la dernière étape. Rien n'est construit ni testé pour l'instant.

## Objectif

Mettre chaque service dans un conteneur Docker, lancer toute l'application en une commande avec docker-compose, puis la déployer dans le cloud avec un pipeline CI/CD.

## Ce que contiendra l'étape

### 1. Un Dockerfile par service

Le conteneur embarque le code du service et ses dépendances (`node_modules`). Même comportement partout : sur le PC du stagiaire, sur le serveur, dans le cloud.

Chaque service — et la gateway — aura son `Dockerfile`, par exemple pour livres-service :

- partir d'une image Node.js ;
- copier `package.json` et installer les dépendances ;
- copier le code ;
- exposer le port du service (4000) ;
- démarrer avec `node server.js`.

### 2. Un fichier docker-compose.yml

Un seul fichier pour lancer toute l'application d'un coup : la gateway, les 6 services, et les bases MongoDB. Une commande, tout démarre.

### 3. Un pipeline CI/CD

À chaque modification du code :

1. les tests tournent automatiquement ;
2. si les tests passent, les images Docker sont construites ;
3. les images sont déployées dans le cloud.

C'est la livraison continue : on livre souvent, en petites quantités, sans peur.

### 4. Le déploiement cloud et le monitoring

- Les conteneurs tournent dans le cloud (plus besoin du PC du stagiaire).
- On surveille les services : sont-ils en vie ? Répondent-ils vite ? Y a-t-il des erreurs ?
- Les secrets (comme le `SECRET` JWT) passent en variables d'environnement, jamais en dur dans le code.

## Le plan, étape par étape (à venir)

Quand l'étape arrive, on fera les phases suivantes, dans l'ordre. Ne pas appliquer maintenant.

### Phase 1 — Installer Docker et vérifier qu'il marche

Docker Desktop est déjà installé (voir le mode opératoire). On vérifie qu'il répond :

```bash
docker --version
```

- Ce que fait la commande : elle affiche la version de Docker installée.
- Ce que tu dois voir : une ligne comme `Docker version 27.0.0` (le numéro exact n'a pas d'importance).

```bash
docker ps
```

- Ce que fait la commande : elle liste les conteneurs qui tournent en ce moment.
- Ce que tu dois voir : un tableau vide (aucun conteneur ne tourne encore), avec les colonnes `CONTAINER ID`, `IMAGE`, `STATUS`, `PORTS`.

### Phase 2 — Écrire le Dockerfile de chaque service

Un `Dockerfile` dit à Docker comment construire l'image du service. Exemple pour livres-service (un fichier par service, le port change) :

```dockerfile
# Dockerfile — l'image de livres-service.
# FROM : on part d'une image Node.js (version 22, celle du cours).
FROM node:22
# WORKDIR : le dossier de travail dans le conteneur.
WORKDIR /app
# COPY : on copie package.json, puis on installe les dépendances.
COPY package.json package-lock.json ./
RUN npm install
# COPY : on copie le reste du code.
COPY . .
# EXPOSE : le port du service (4000 pour livres-service).
EXPOSE 4000
# CMD : la commande qui lance le service dans le conteneur.
CMD ["node", "server.js"]
```

- Ce que fait chaque ligne est expliqué en commentaire, au-dessus d'elle. On écrira un `Dockerfile` par service (et un pour la gateway), en changeant seulement le port (`EXPOSE`).

### Phase 3 — Construire l'image

Dans le dossier du service, on construit l'image :

```bash
docker build -t livres-service .
```

- Ce que fait la commande : `docker build` lit le `Dockerfile` et construit l'image. L'option `-t livres-service` donne un nom à l'image. Le `.` à la fin veut dire : « le Dockerfile est ici ».
- Ce que tu dois voir : les étapes de construction, puis une ligne `Successfully tagged livres-service:latest`.

### Phase 4 — Lancer le conteneur

```bash
docker run -p 4000:4000 livres-service
```

- Ce que fait la commande : `docker run` lance un conteneur à partir de l'image. L'option `-p 4000:4000` relie le port 4000 du conteneur au port 4000 du PC : on peut tester avec `curl http://localhost:4000/livres` comme avant.
- Ce que tu dois voir : `Serveur démarré : http://localhost:4000`. Pour arrêter : `Ctrl+C`. Pour voir les conteneurs qui tournent : `docker ps`.

### Phase 5 — Lancer toute l'application avec docker-compose

Un seul fichier `docker-compose.yml` pour lancer la gateway, les 6 services et les bases MongoDB d'un coup. Exemple (un bloc par service) :

```yaml
services:
  gateway:
    build: ./gateway
    ports:
      - "3000:3000"
  livres-service:
    build: ./livres-service
    ports:
      - "4000:4000"
```

- `build: ./gateway` veut dire : « construis l'image à partir du dossier `gateway` ».
- `ports: "3000:3000"` veut dire : « relie le port 3000 du conteneur au port 3000 du PC ».

```bash
docker compose up
```

- Ce que fait la commande : elle lit `docker-compose.yml` et lance toute l'application d'un coup.
- Ce que tu dois voir : les messages de démarrage de chaque service, l'un après l'autre. Pour tout arrêter : `docker compose down`.

### Phase 6 — Le pipeline CI/CD

À chaque modification du code (quand on pousse sur GitHub) :

1. les tests tournent automatiquement ;
2. si les tests passent, les images Docker sont construites ;
3. les images sont déployées dans le cloud.

C'est la livraison continue : on livre souvent, en petites quantités, sans peur. Le pipeline sera écrit quand l'étape arrive (les tests automatiques seront ajoutés à ce moment-là).

### Phase 7 — Le déploiement cloud et le monitoring

- Les conteneurs tournent dans le cloud (plus besoin du PC du stagiaire).
- On surveille les services : sont-ils en vie ? Répondent-ils vite ? Y a-t-il des erreurs ?
- Les secrets (comme le `SECRET` JWT) passent en variables d'environnement, jamais en dur dans le code.

## Prérequis (à installer chez soi, avec connexion, quand l'étape arrive)

- Docker Desktop installé et testé.
- Un compte sur la plateforme cloud choisie en cours.

## À retenir

- Un conteneur = le code + les dépendances, même comportement partout.
- docker-compose lance toute l'application en une commande.
- CI/CD = tests automatiques + construction des images + déploiement, à chaque modification.
- Les secrets ne sont jamais dans le code.
