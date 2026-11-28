# Introduction : le cloud native

## Objectif

Comprendre ce qu'est une application cloud native, la différence entre un monolithe et des microservices, et pourquoi on construit l'application bibliothèque de cette façon.

## Rappel : les 5 piliers du cloud native

Une application cloud native est pensée pour tourner dans le cloud, pas simplement « hébergée » dans le cloud. Elle repose sur 5 piliers :

1. **Microservices** : l'application est découpée en petits services indépendants. Chaque service fait une seule chose, et la fait bien.
2. **Conteneurs** : chaque service tourne dans un conteneur, avec son code et ses dépendances. Même comportement partout : sur le PC du stagiaire, sur le serveur, dans le cloud.
3. **Livraison continue** : on livre souvent, en petites quantités, au lieu d'une grosse livraison tous les mois. Moins de risque à chaque fois.
4. **Infrastructure as Code** : l'infrastructure (serveurs, réseaux, bases) est décrite dans des fichiers, comme du code. On peut la refaire à l'identique en une commande.
5. **Culture DevOps** : les développeurs et les exploitants travaillent ensemble, avec automatisation et mesure. Plus de « mur » entre les deux équipes.

## Monolithe vs microservices

|  | Monolithe | Microservices |
| --- | --- | --- |
| Code | Une seule application, tout ensemble | Plusieurs petits services, chacun indépendant |
| Déploiement | On déploie tout d'un coup | On déploie un service à la fois |
| Panne | Une erreur peut arrêter toute l'application | Une panne touche un seul service, les autres continuent |
| Équipe | Une seule équipe sur tout le code | Une équipe par service, possible en parallèle |
| Complexité | Simple au début, difficile quand ça grandit | Plus complexe au début (communication, déploiement) |

Le monolithe n'est pas « mauvais ». Il est simple, et c'est le bon point de départ. On le découpe quand il devient trop gros pour une seule équipe, ou quand on veut déployer une partie sans toucher au reste.

## Le cas bibliothèque

Notre application gère une bibliothèque :

- un catalogue de livres ;
- des adhérents qui empruntent et rendent des livres ;
- des amendes de retard et des abonnements payants ;
- une authentification avec des rôles (admin, bibliothécaire, adhérent).

On commence par un monolithe « livres » (étape 0), puis on découpe, service par service, jusqu'à 6 microservices et une gateway. Chaque étape est testée avant de passer à la suivante.

## À retenir

- Cloud native = microservices + conteneurs + livraison continue + Infrastructure as Code + culture DevOps.
- Monolithe : simple au début, on le découpe quand il devient trop gros.
- Microservices : un service = une responsabilité + ses propres données.
