# Bibliothèque Cloud Native — Cours M206 (OFPPT, DEVOWFS 2e année)

On construit, pas à pas, une application bibliothèque **cloud native à microservices** en Node.js et Express.

Le projet est **complet** : le monolithe « livres » (étape 0), les 6 microservices et la gateway (étapes 1 à 6) sont construits et testés. Il ne reste « à venir » que la persistance MongoDB (étape 7) et Docker / cloud (étape 8).

Ce dépôt suit le **Cours 2 (slides 40 à 46)** : définition d'une API et d'une API REST, méthodes HTTP, codes de statut — et l'étape 0 est la solution de l'**exercice de 15 minutes** du Cours 2 (les 5 appels des livres, le JSON, la 404).

## Architecture

```mermaid
flowchart TD
    Client["Client : navigateur, curl, Postman"] --> GW["Gateway : port 3000<br/>point d'entrée unique"]
    GW --> L["livres-service : 4000<br/>catalogue"]
    GW --> E["emprunts-service : 4001<br/>emprunts et retours"]
    GW --> A["auth-service : 4002<br/>comptes et JWT"]
    GW --> AD["adherents-service : 4003<br/>adhérents"]
    GW --> P["paiement-service : 4004<br/>amendes en MAD"]
    GW --> N["notification-service : 4005<br/>rappels"]
    E -.->|GET /livres/:id<br/>PUT /livres/:id| L
    E -.->|GET /adherents/:id| AD
    P -.->|GET /emprunts/:id| E
    N -.->|GET /emprunts| E
    GW -.->|GET /auth/verifier| A
```

Le client ne parle qu'à la **gateway (port 3000)**. Les flèches en pointillés sont les appels entre services, en HTTP : un service ne lit jamais les données d'un autre, il l'appelle.

## Objectifs

À la fin du cours, le stagiaire sait :

- expliquer ce qu'est une application cloud native (microservices, conteneurs, livraison continue, Infrastructure as Code, DevOps) ;
- construire une API REST en Node.js et Express ;
- savoir lire un appel d'API : méthode + URL + réponse JSON (Cours 2) ;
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
| gateway | 3000 | Point d'entrée unique, route vers les services, vérifie le token JWT |
| livres-service | 4000 | Catalogue : livres, disponibilité, recherche |
| emprunts-service | 4001 | Emprunter, retourner, retards |
| auth-service | 4002 | Inscription, connexion, JWT, rôles |
| adhérents-service | 4003 | Inscription et profils des adhérents |
| paiement-service | 4004 | Amendes de retard (5 MAD par jour) et paiements |
| notification-service | 4005 | Rappels de retour |

## Prérequis

- **Node.js LTS 22+** installé. Vérifier avec `node -v` (doit afficher `v22` ou plus).
- **VS Code** installé.
- **Postman** ou **Thunder Client** (extension VS Code) pour tester POST, PUT et DELETE. Le navigateur ne sait faire que GET.
- **MongoDB installé, mais pas utilisé tout de suite.** Il servira à l'étape 7, après le découpage.

> **Important — pas d'internet en salle.** Tout s'installe chez soi, à l'avance, avec connexion. On apporte en cours le dossier complet du projet **avec `node_modules`**, sur clé USB par exemple. Ne jamais supprimer `node_modules`.
>
> **Si tu clones le dépôt fini depuis GitHub :** le dossier `node_modules/` n'est pas dans le dépôt. Chez toi, avec internet, va dans chaque dossier de service et lance `npm install` (une fois par service). Pas besoin de `npm init -y` : le `package.json` est déjà là, `npm install` installe tout ce qu'il contient. Ensuite, apporte le dossier complet avec `node_modules` en cours, sur clé USB.

## Plan des étapes

| Étape | Contenu | Fiche | Statut |
| --- | --- | --- | --- |
| — | Introduction : le cloud native | [cours/00-introduction.md](cours/00-introduction.md) | À lire d'abord |
| 0 | Le monolithe livres + **Express en détail** | [cours/01-monolithe.md](cours/01-monolithe.md) | Fait, testé |
| 1 | Découpage : livres-service | [cours/02-decoupage-livres.md](cours/02-decoupage-livres.md) | Fait, testé |
| 2 | Adhérents et emprunts | [cours/03-adherents-emprunts.md](cours/03-adherents-emprunts.md) | Fait, testé |
| 3 | Authentification JWT + Bcrypt | [cours/04-auth.md](cours/04-auth.md) | Fait, testé |
| 4 | Paiement | [cours/05-paiement.md](cours/05-paiement.md) | Fait, testé |
| 5 | Notifications | [cours/06-notifications.md](cours/06-notifications.md) | Fait, testé |
| 6 | Gateway | [cours/07-gateway.md](cours/07-gateway.md) | Fait, testé |
| 7 | MongoDB, une base par service | [cours/08-mongodb.md](cours/08-mongodb.md) | À venir |
| 8 | Docker et cloud | [cours/09-docker-cloud.md](cours/09-docker-cloud.md) | À venir |
| Annexe | JWT de A à Z : histoire, entreprises, anatomie du token | [cours/10-jwt-de-a-a-z.md](cours/10-jwt-de-a-a-z.md) | Fait |

## Comment lancer chaque service

Un terminal par service, dans cet ordre (la gateway en dernier, elle appelle les services) :

```bash
cd code/livres-service && node server.js          # port 4000
cd code/emprunts-service && node server.js        # port 4001
cd code/auth-service && node server.js            # port 4002
cd code/adherents-service && node server.js       # port 4003
cd code/paiement-service && node server.js        # port 4004
cd code/notification-service && node server.js    # port 4005
cd code/gateway && node server.js                 # port 3000
```

Attendu dans chaque terminal : `Serveur démarré : http://localhost:400X` (ou `Gateway démarrée : http://localhost:3000`).

Attention : le monolithe (étape 0, `code/monolithe/`) utilise aussi le port 3000. On ne peut pas faire tourner le monolithe et la gateway en même temps :

```bash
cd code/monolithe && node server.js               # port 3000, à tester seul
```

Pour tester, le client ne connaît que la gateway : `curl http://localhost:3000/livres`. Les commandes de test complètes (curl) sont dans chaque fiche du dossier `cours/`, et le flux de bout en bout est dans le [guide de présentation](guide-presentation.md).

## Structure du repo

```text
bibliotheque-cloud-native-m206/
├── README.md                    ← ce fichier
├── guide-presentation.md        ← plan de présentation du projet (12/12)
├── .gitignore                   ← node_modules/ n'est pas versionné
├── cours/
│   ├── 00-introduction.md       ← le cloud native, l'API REST (Cours 2)
│   ├── 01-monolithe.md          ← étape 0 : monolithe + Express en détail
│   ├── 02-decoupage-livres.md   ← étape 1 : livres-service
│   ├── 03-adherents-emprunts.md ← étape 2 : adhérents + emprunts
│   ├── 04-auth.md               ← étape 3 : JWT + Bcrypt, chiffrement vs hachage
│   ├── 05-paiement.md           ← étape 4 : amendes et paiements
│   ├── 06-notifications.md      ← étape 5 : rappels de retour
│   ├── 07-gateway.md            ← étape 6 : gateway
│   ├── 08-mongodb.md            ← étape 7 : MongoDB (à venir)
│   ├── 09-docker-cloud.md       ← étape 8 : Docker et cloud (à venir)
│   ├── 10-jwt-de-a-a-z.md        ← annexe : JWT de A à Z (histoire, entreprises, token)
│   ├── images/                   ← images des fiches (token JWT, flux JWT)
│   └── exemples/                 ← exemples de code (mini-serveur JWT Express)
└── code/
    ├── monolithe/               ← étape 0, port 3000
    │   ├── server.js
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── data/
    │   │   └── livres.js
    │   └── routes/
    │       └── livres.js
    ├── livres-service/          ← étape 1, port 4000
    │   ├── server.js
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── data/
    │   │   └── livres.js
    │   └── routes/
    │       └── livres.js
    ├── emprunts-service/        ← étape 2, port 4001
    │   ├── server.js
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── data/
    │   │   └── emprunts.js
    │   └── routes/
    │       └── emprunts.js
    ├── adherents-service/       ← étape 2, port 4003
    │   ├── server.js
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── data/
    │   │   └── adherents.js
    │   └── routes/
    │       └── adherents.js
    ├── auth-service/            ← étape 3, port 4002
    │   ├── server.js
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── data/
    │   │   └── comptes.js
    │   └── routes/
    │       └── auth.js
    ├── paiement-service/        ← étape 4, port 4004
    │   ├── server.js
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── data/
    │   │   └── paiement.js
    │   └── routes/
    │       └── paiement.js
    ├── notification-service/    ← étape 5, port 4005
    │   ├── server.js
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── data/
    │   │   └── rappels.js
    │   └── routes/
    │       └── notifications.js
    └── gateway/                 ← étape 6, port 3000
        ├── server.js
        ├── package.json
        └── package-lock.json
```

Chaque service a la même structure : `server.js` (point d'entrée), `data/` (données en mémoire), `routes/` (les routes), `package.json` (avec `npm start`), `package-lock.json`. Le dossier `node_modules/` est installé dans chaque service, mais il n'est pas dans le dépôt (voir `.gitignore`). Chaque dossier de service contient aussi un `README.md` : ce que fait le service, ses commandes et ses routes.

## Règles d'or

1. **Un service = une responsabilité + ses propres données.** Jamais de données partagées entre deux services.
2. **Les services se parlent en HTTP.** Un service ne lit jamais les données d'un autre, il l'appelle.
3. **Une étape testée avant de passer à la suivante.** Si ça ne marche pas, on ne passe pas à l'étape d'après.
4. **Ne jamais supprimer `node_modules`.** Sans internet en salle, on ne peut pas le réinstaller.
5. **CommonJS** (`require` / `module.exports`), pas d'ESM `import` : c'est le système du cours, le plus simple pour débuter, et la performance est la même (mesurée : aucune différence significative entre `require` et `import` pour cette API).

## Comment utiliser le cours

1. Lire les fichiers du dossier [`cours/`](cours/) dans l'ordre, de `00` à `10` (la fiche `10` est une annexe sur JWT).
2. Chaque fichier contient : objectif, ce qu'on construit, commandes, code, vérification (curl), erreurs fréquentes, « à retenir ».
3. Le code de chaque étape est dans le dossier [`code/`](code/), un dossier par service, avec `node_modules` déjà installé.
4. Pour démarrer un service : `cd` dans son dossier, puis `node server.js` (ou `npm start`).
5. Pour présenter le projet : suivre le [`guide-presentation.md`](guide-presentation.md) (plan étape par étape, démo en direct, questions fréquentes).
