# Introduction : le cloud native

## Objectif

Comprendre ce qu'est une application cloud native, la différence entre un monolithe et des microservices, et pourquoi on construit l'application bibliothèque de cette façon.

## Avant de commencer : le terminal, pas à pas

Tout le cours se fait dans le **terminal** (la fenêtre noire où on tape des commandes). Si tu n'as jamais utilisé le terminal, cette section est pour toi. Lis-la une fois, puis reviens-y quand tu en as besoin.

### Ouvrir le terminal

Dans VS Code : menu **Terminal > Nouveau terminal**. Une fenêtre s'ouvre en bas de VS Code, avec une ligne qui attend tes commandes. Cette ligne s'appelle **l'invite** : c'est là que tu tapes.

### Vérifier que Node.js est installé

**Étape 1 — Vérifie Node.js :**

```bash
node -v
```

- Ce que fait la commande : elle affiche la version de Node.js installée.
- Ce que tu dois voir : `v22.x.x` ou plus (par exemple `v22.14.0`). Le numéro exact n'a pas d'importance, tant qu'il commence par `v22` (ou plus).

**Étape 2 — Vérifie npm :**

```bash
npm -v
```

- Ce que fait la commande : elle affiche la version de npm, l'outil qui installe les librairies.
- Ce que tu dois voir : un numéro comme `10.9.4`. Le numéro exact n'a pas d'importance.

Si l'une des deux commandes répond `command not found` (commande introuvable), Node.js n'est pas installé : installe-le chez toi, avec connexion, avant le cours (voir le mode opératoire).

### Les 6 commandes du terminal à connaître

| Commande | Ce qu'elle fait | Exemple |
| --- | --- | --- |
| `pwd` | Montre dans quel dossier tu es | `pwd` |
| `ls` | Liste ce qu'il y a dans le dossier | `ls` |
| `mkdir nom` | Crée un dossier qui s'appelle `nom` | `mkdir bibliotheque` |
| `cd nom` | Entre dans le dossier `nom` | `cd bibliotheque` |
| `cd ..` | Remonte dans le dossier parent | `cd ..` |
| `Ctrl+C` | Arrête le programme qui tourne | (c'est une touche, pas une commande tapée) |

- `mkdir` veut dire *make directory* (créer un dossier). Après `mkdir`, le terminal n'affiche rien : silence = ça a marché. Vérifie avec `ls`.
- `cd` veut dire *change directory* (changer de dossier). Après `cd`, le terminal n'affiche rien non plus. Vérifie avec `pwd`.
- `cd ..` : les deux points veulent dire « le dossier parent ». Si tu es dans `bibliotheque/livres-service`, `cd ..` te ramène dans `bibliotheque`.

### Créer le dossier du projet

**Étape 3 — Crée le dossier qui contiendra tout le projet :**

```bash
mkdir bibliotheque
```

- Ce que fait la commande : elle crée un dossier qui s'appelle `bibliotheque`.
- Ce que tu dois voir : rien (silence = ça a marché). Vérifie avec `ls` : tu dois voir `bibliotheque` dans la liste.

**Étape 4 — Entre dans ce dossier :**

```bash
cd bibliotheque
```

- Ce que fait la commande : elle entre dans le dossier `bibliotheque`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin affiché doit se terminer par `bibliotheque`.

C'est dans ce dossier `bibliotheque` que tu créeras un dossier par service, côte à côte : `bibliotheque-api` (le monolithe, étape 0), `livres-service` (étape 1), `emprunts-service` et `adherents-service` (étape 2), `auth-service` (étape 3), `paiement-service` (étape 4), `notification-service` (étape 5), `gateway` (étape 6). Ne crée jamais un service à l'intérieur d'un autre.

### Comment on travaille : un terminal par service

- **Un terminal = un programme qui tourne.** Quand tu lances `node server.js`, le terminal est bloqué : il affiche les messages du serveur et n'accepte plus de commandes. Pour taper d'autres commandes (par exemple `curl` pour tester), ouvre un **deuxième terminal** (Terminal > Nouveau terminal).
- **Pour arrêter un serveur : `Ctrl+C`** (la touche Ctrl + la touche C en même temps). Le serveur s'arrête, et le terminal accepte de nouveau des commandes.
- **Pas d'internet en salle.** Tout s'installe chez soi, à l'avance, avec connexion. On apporte en cours le dossier complet du projet **avec `node_modules`**, sur clé USB par exemple. Ne jamais supprimer `node_modules`.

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

## Pourquoi les services se parlent par API REST

C'est le Cours 2 (slides 40 à 46) : avant de découper, il faut comprendre comment deux morceaux de logiciel se parlent. La réponse, c'est l'**API**.

### Une API, c'est un intermédiaire — et un contrat

Une **API** (interface de programmation d'application, de l'anglais *Application Programming Interface*) est un ensemble de définitions et de protocoles qui facilite la création et l'intégration de logiciels. Plus simplement : c'est **l'intermédiaire qui permet à deux systèmes informatiques totalement indépendants d'interagir entre eux, de manière automatique, sans intervention humaine**.

Elle est parfois considérée comme un **contrat entre un fournisseur d'informations et un utilisateur d'informations** :
- le **consommateur** (l'appel) : ce que l'utilisateur doit fournir pour que sa demande soit comprise ;
- le **producteur** (la réponse) : ce que le fournisseur s'engage à renvoyer.

Tant que les deux parties respectent le contrat, chacune peut changer son fonctionnement interne sans prévenir l'autre.

**Exemple du cours, l'API météo** : l'utilisateur fournit un **code postal**, et le producteur renvoie une réponse en **deux parties** : la **température maximale** et la **température minimale**. Quand une application de voyage affiche la météo de votre destination, elle n'a pas de station météo : elle a appelé l'API d'un service météo.

### REST : des règles pour structurer l'API

**Roy Fielding** a défini **REST** comme un **style architectural** et une **méthodologie** pour les services Internet. REST n'est pas une technologie ni un langage : c'est une **façon de concevoir** les API, avec des règles à respecter. Sa forme complète : **interface de programmation d'applications de transfert d'état représentationnel** (en anglais *Representational State Transfer*).

Deux mots-clés à retenir :
- **ressource** : la chose que l'on demande (un utilisateur, un livre, une météo) ;
- **représentation** : la description de son état, renvoyée par l'API — au format **JSON, XML ou HTML**, et en pratique presque toujours **JSON**, parce qu'il est léger et lisible par tous les langages.

Exemple du cours : quand on demande à l'API Twitter l'objet d'un utilisateur, elle renvoie son état — son nom, ses abonnés, ses publications. Exemple de représentation JSON : `{ "id": 42, "nom": "Sara", "abonnes": 120 }`.

REST découpe aussi chaque transaction en petits composants : on comprend, on teste et on remplace chaque morceau séparément — exactement comme les microservices.

### Le dialogue : requête → réponse

**Chaque URL est une demande (request)**, et **les données renvoyées sont la réponse (response)**. La requête dit **quoi faire et sur quoi** ; la réponse renvoie **les données et un code de statut**.

| Élément | Rôle | Exemple |
| --- | --- | --- |
| Méthode HTTP | Le verbe : ce que l'on veut faire | `GET` |
| URL | La ressource : sur quoi on le fait | `/livres/12` |
| Réponse JSON | La représentation de la ressource | `{ "id": 12, "titre": "..." }` |
| Code de statut | Le résultat de la demande | `200 OK` |

Les 5 méthodes HTTP (protocole **RFC 2616**) : **GET** (lire), **POST** (créer), **PUT** (remplacer), **PATCH** (modifier en partie), **DELETE** (supprimer). Les 5 codes à connaître : **200 OK** (réussi), **201 Created** (créé), **400 Bad Request** (requête mal formée), **404 Not Found** (ressource absente), **500 Internal Server Error** (erreur du serveur).

> **La règle d'or** : dans une API REST, **l'URL nomme la ressource** (un nom : `/livres`, `/utilisateurs/42`) et **la méthode HTTP dit l'action** (un verbe : GET, POST, PUT, PATCH, DELETE). On n'écrit jamais d'URL comme `/supprimerLivre` ou `/getLivres` : le verbe est déjà dans la méthode.

C'est exactement ce que fait notre application : chaque microservice expose une API REST, et les services se parlent entre eux par des appels HTTP — comme le montre l'exercice de 15 minutes du Cours 2, qui construit l'API des livres (étape 0).

## À retenir

- Cloud native = microservices + conteneurs + livraison continue + Infrastructure as Code + culture DevOps.
- Monolithe : simple au début, on le découpe quand il devient trop gros.
- Microservices : un service = une responsabilité + ses propres données.
- Une API, c'est un contrat : une requête (méthode + URL) → une réponse (JSON + code de statut). La ressource est dans l'URL, l'action dans la méthode.
