# Bibliothèque Cloud Native — Cours M206 (OFPPT, DEVOWFS 2e année)

On construit, pas à pas, une application bibliothèque **cloud native à microservices** en Node.js et Express.

Point de départ : une API REST monolithe « livres » (Express, données en mémoire, port 3000), déjà construite et testée en cours. On la découpe ensuite en microservices, un par un.

## Objectifs

À la fin du cours, le stagiaire sait :

- expliquer ce qu'est une application cloud native (microservices, conteneurs, livraison continue, Infrastructure as Code, DevOps) ;
- construire une API REST en Node.js et Express ;
- découper un monolithe en microservices, chacun avec ses propres données ;
- faire communiquer les services entre eux en HTTP ;
- protéger des routes avec JWT et des rôles ;
- préparer le déploiement en conteneurs et dans le cloud.

## Ce qu'on va construire

Une application de gestion de bibliothèque :

- un catalogue de livres ;
- des adhérents qui empruntent et rendent des livres ;
- des amendes de retard et des abonnements payants ;
- une authentification par JWT avec des rôles (admin, bibliothécaire, adhérent) ;
- une porte d'entrée unique (la gateway).

## Les services

| Service | Port | Rôle |
| --- | --- | --- |
| gateway | 3000 | Point d'entrée unique, route vers les services |
| livres-service | 4000 | Catalogue : livres, disponibilité, recherche |
| emprunts-service | 4001 | Emprunter, retourner, retards |
| auth-service | 4002 | Inscription, connexion, JWT, rôles |
| adhérents-service | 4003 | Inscription et profils des adhérents |
| paiement-service | 4004 | Amendes de retard et abonnements |
| notification-service | 4005 | Rappels de retour (optionnel, à la fin) |

## Prérequis

- **Node.js LTS 22+** installé. Vérifier avec `node -v` (doit afficher `v22` ou plus).
- **VS Code** installé.
- **Postman** ou **Thunder Client** (extension VS Code) pour tester POST, PUT et DELETE. Le navigateur ne sait faire que GET.
- **MongoDB installé, mais pas utilisé tout de suite.** Il servira à l'étape 6, après le découpage.

> **Important — pas d'internet en salle.** Tout s'installe chez soi, à l'avance, avec connexion. On apporte en cours le dossier complet du projet **avec `node_modules`**, sur clé USB par exemple. Ne jamais supprimer `node_modules`.

## Plan des étapes

| Étape | Contenu | Statut |
| --- | --- | --- |
| — | [Introduction : le cloud native](cours/00-introduction.md) | À lire d'abord |
| 0 | [Le monolithe livres](cours/01-monolithe.md) | Fait, testé en cours |
| 1 | [Découpage : livres-service](cours/02-decoupage-livres.md) | Fait |
| 2 | [Adhérents et emprunts](cours/03-adherents-emprunts.md) | Architecture cible |
| 3 | [Authentification JWT](cours/04-auth.md) | Architecture cible |
| 4 | [Paiement](cours/05-paiement.md) | Architecture cible |
| 5 | [Gateway](cours/06-gateway.md) | Architecture cible |
| 6 | [MongoDB, une base par service](cours/07-mongodb.md) | À venir |
| 7 | [Docker et cloud](cours/08-docker-cloud.md) | À venir |

« Architecture cible » veut dire : le plan et le code d'exemple sont définis, mais l'étape n'est pas encore construite ni testée en séance. Les étapes 6 et 7 sont marquées « à venir ».

## Règles d'or

1. **Un service = une responsabilité + ses propres données.** Jamais de données partagées entre deux services.
2. **Les services se parlent en HTTP.** Un service ne lit jamais les données d'un autre, il l'appelle.
3. **Une étape testée avant de passer à la suivante.** Si ça ne marche pas, on ne passe pas à l'étape d'après.
4. **Ne jamais supprimer `node_modules`.** Sans internet en salle, on ne peut pas le réinstaller.

## Comment utiliser le cours

1. Lire les fichiers du dossier [`cours/`](cours/) dans l'ordre, de `00` à `08`.
2. Chaque fichier contient : objectif, ce qu'on construit, commandes, code, vérification, erreurs fréquentes, « à retenir ».
3. Le code des étapes 0 et 1 est dans le dossier [`code/`](code/) :
   - [`code/monolithe/`](code/monolithe/) : l'API monolithe complète (étape 0).
   - [`code/livres-service/`](code/livres-service/) : le service livres découpé, port 4000 (étape 1).
4. Pour démarrer un projet : `cd` dans son dossier, puis `node server.js` (ou `npm start`).
