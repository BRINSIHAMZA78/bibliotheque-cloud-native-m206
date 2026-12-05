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

## Prérequis (à installer chez soi, avec connexion, quand l'étape arrive)

- Docker Desktop installé et testé.
- Un compte sur la plateforme cloud choisie en cours.

## À retenir

- Un conteneur = le code + les dépendances, même comportement partout.
- docker-compose lance toute l'application en une commande.
- CI/CD = tests automatiques + construction des images + déploiement, à chaque modification.
- Les secrets ne sont jamais dans le code.
