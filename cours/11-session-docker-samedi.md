# Session Docker — M206 Cloud Native
## Samedi 19 décembre 2026 — FS201 (08h–13h) et FS202 (13h30–18h30)

Objectif de la journée : chaque stagiaire repart avec **toute l'application bibliothèque lancée en une seule commande** : `docker compose up`.

---

## Docker : pourquoi, quand, où ?

### Pourquoi Docker ?

Le problème : « Ça marche sur mon PC, mais pas chez toi. » Versions différentes, dépendances manquantes.
Docker règle ça : on met le code, Node et les dépendances dans une boîte fermée, le conteneur. La boîte marche partout pareil.

### Quand utiliser Docker ?

- Quand l'application a plusieurs services, comme notre bibliothèque : 7 services à lancer.
- Quand on veut le même environnement en développement, en test et en production.
- Quand on déploie souvent et qu'on veut revenir en arrière facilement.

### Quand ne pas l'utiliser ?

- Pour un petit script simple, c'est trop lourd.
- Quand on a besoin d'une interface graphique lourde.

### Où tourne Docker ?

- Sur ton PC, pour développer.
- Sur un serveur, pour la production.
- Dans le cloud : AWS, Azure, Google Cloud. Tous acceptent les conteneurs.

### L'exemple de notre bibliothèque

Avant, pour lancer la bibliothèque, il fallait ouvrir 7 terminaux et lancer 7 commandes. Avec Docker, une seule commande : `docker compose up`. Et sur n'importe quel PC, ça marche pareil.


## Avant samedi — checklist formateur

- [ ] Docker Desktop installé sur les postes de la salle (ou demander aux stagiaires de l'installer chez eux avant, avec connexion)
- [ ] Tester sur un poste de la salle : `docker --version` et `docker run hello-world`
- [ ] Pré-télécharger les images si la connexion de la salle est lente : `docker pull node:22-alpine` et `docker pull hello-world`
- [ ] Le projet bibliothèque est sur le poste de chaque stagiaire (clone du dépôt GitHub)
- [ ] Préparer une clé USB avec : le projet, les Dockerfiles corrigés, le docker-compose.yml corrigé (plan B si internet tombe)

**Le piège n°1 de la journée, à annoncer dès le début :** dans un conteneur, `localhost` ne veut plus dire « mon PC ». Il veut dire « ce conteneur lui-même ». C'est pour ça qu'on va remplacer les adresses `http://localhost:4000` par des variables d'environnement. Celui qui comprend ça a compris Docker.

---

## Déroulé (5 heures, même plan matin et après-midi)

### Bloc 1 — Théorie (45 min)

1. **Le problème** : « Ça marche sur mon PC » — versions de Node différentes, dépendances manquantes, ça casse chez le voisin.
2. **La solution** : le conteneur embarque le code + Node + les dépendances. Même comportement partout.
3. **Image vs conteneur** : l'image est la recette figée, le conteneur est le plat en train de cuire. Une image → plusieurs conteneurs.
4. **Conteneur vs machine virtuelle** : la VM embarque un système complet (lourd, minutes), le conteneur partage le noyau (léger, secondes).
5. **Les 4 mots** : Dockerfile (la recette), image (le résultat), conteneur (l'exécution), registre (Docker Hub, l'entrepôt d'images).

Phrase à retenir pour les stagiaires : **« On ne livre plus du code, on livre un conteneur. »**

### Bloc 2 — Premier conteneur (30 min)

```bash
docker --version
docker run hello-world
docker run -it node:22-alpine node --version
docker ps
docker ps -a
docker images
```

À faire observer : la première fois, Docker télécharge l'image ; la deuxième fois, c'est instantané. `docker ps` = conteneurs en cours, `docker ps -a` = tous, même arrêtés.

### Bloc 3 — TP1 : Dockerfile de livres-service (1 h)

Dans `code/livres-service`, créer deux fichiers.

`.dockerignore` (évite de copier les node_modules du PC dans l'image) :
```
node_modules
npm-debug.log
```

`Dockerfile` :
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 4000
CMD ["node", "server.js"]
```

Expliquer chaque ligne. Insister sur l'ordre : `package.json` d'abord, code ensuite → Docker met en cache l'installation des dépendances, les reconstructions sont rapides.

```bash
docker build -t livres-service .
docker run -p 4000:4000 livres-service
```

Test dans un autre terminal : `curl http://localhost:4000/livres` ou le navigateur.

Expliquer `-p 4000:4000` : port du PC : port du conteneur. Sans `-p`, le service tourne mais personne ne peut l'atteindre de l'extérieur.

Arrêt : `Ctrl+C`, puis `docker ps -a` pour montrer le conteneur arrêté.

**Point de contrôle TP1** : tout le monde voit la liste des livres via le conteneur. Ne pas avancer tant que ce n'est pas le cas pour au moins 90 % de la salle.

### Pause (15 min)

### Bloc 4 — TP2 : tous les services + le piège localhost (1 h 15)

1. Chaque stagiaire écrit le Dockerfile des 5 autres services et de la gateway (même modèle, seul `EXPOSE` change : 4001, 4002, 4003, 4004, 4005, 3000).
2. Lancer deux conteneurs à la main (livres + emprunts) et tester un emprunt → **ça casse**. Laisser les stagiaires chercher 5 minutes, puis expliquer : emprunts-service appelle `http://localhost:4000`, mais dans son conteneur, localhost = lui-même. Il n'y a pas de livres-service chez lui.
3. La correction propre : les adresses deviennent des variables d'environnement, avec localhost comme valeur par défaut (le code continue de marcher sans Docker) :

```js
// emprunts-service/routes/emprunts.js
const LIVRES_URL = process.env.LIVRES_URL || 'http://localhost:4000';
const ADHERENTS_URL = process.env.ADHERENTS_URL || 'http://localhost:4003';
```

Même chose dans paiement-service (`EMPRUNTS_URL`), notification-service (`EMPRUNTS_URL`) et la gateway (les 6 adresses + l'appel de vérification JWT).

### Bloc 5 — TP3 : docker-compose, une commande pour tout (1 h)

`docker-compose.yml` à la racine de `code/` :

```yaml
services:
  gateway:
    build: ./gateway
    ports:
      - "3000:3000"
    environment:
      LIVRES_URL: http://livres-service:4000
      EMPRUNTS_URL: http://emprunts-service:4001
      AUTH_URL: http://auth-service:4002
      ADHERENTS_URL: http://adherents-service:4003
      PAIEMENT_URL: http://paiement-service:4004
      NOTIFICATIONS_URL: http://notification-service:4005
    depends_on:
      - livres-service
      - emprunts-service
      - auth-service
      - adherents-service
      - paiement-service
      - notification-service

  livres-service:
    build: ./livres-service
    ports:
      - "4000:4000"

  emprunts-service:
    build: ./emprunts-service
    ports:
      - "4001:4001"
    environment:
      LIVRES_URL: http://livres-service:4000
      ADHERENTS_URL: http://adherents-service:4003

  auth-service:
    build: ./auth-service
    ports:
      - "4002:4002"
    environment:
      JWT_SECRET: secret-de-la-classe

  adherents-service:
    build: ./adherents-service
    ports:
      - "4003:4003"

  paiement-service:
    build: ./paiement-service
    ports:
      - "4004:4004"
    environment:
      EMPRUNTS_URL: http://emprunts-service:4001

  notification-service:
    build: ./notification-service
    ports:
      - "4005:4005"
    environment:
      EMPRUNTS_URL: http://emprunts-service:4001
```

Le concept clé : dans le réseau créé par compose, **chaque service est joignable par son nom**. `http://livres-service:4000` remplace `http://localhost:4000`. C'est le DNS interne de Docker.

```bash
docker compose up --build
docker compose ps
docker compose logs gateway
docker compose down
```

Test final de bout en bout via la gateway (port 3000) : inscription, connexion, liste des livres, emprunt, retour. Tout doit passer comme avant, mais lancé en une commande.

**Point de contrôle TP3** : `docker compose up` démarre les 7 conteneurs, le scénario complet passe par la gateway.

### Bloc 6 — Clôture (15 min)

- Récapitulatif : Dockerfile, image, conteneur, port, variable d'environnement, réseau compose, nom de service.
- La suite du module : pousser les images sur Docker Hub, déployer dans le cloud, CI/CD à chaque push GitHub.
- Devoir : refaire le TP3 chez soi, capture d'écran de `docker compose ps` avec les 7 conteneurs en cours.

---

## Erreurs fréquentes et réponses

| Symptôme | Cause | Réponse |
|---|---|---|
| `port is already allocated` | Le service tourne encore en local (node server.js) | Arrêter le processus local, ou changer le port de gauche : `-p 4001:4000` |
| `Cannot connect to the Docker daemon` | Docker Desktop pas démarré | Lancer Docker Desktop, attendre l'icône verte |
| Build très lent / échoue au téléchargement | Connexion de la salle | Images pré-téléchargées, clé USB de secours |
| Le service répond en direct mais pas via la gateway | Adresse localhost restée dans le code | Vérifier les variables d'environnement du compose |
| `COPY failed: file not found` | Mauvais dossier au moment du build | Se placer dans le dossier du service, le `.` final compte |
| Modifications du code non prises en compte | Image pas reconstruite | `docker compose up --build` |

## Questions de contrôle (oral, fin de séance)

1. Quelle est la différence entre une image et un conteneur ?
2. À quoi sert `-p 4000:4000` ? Que se passe-t-il sans ?
3. Dans un conteneur, que désigne `localhost` ?
4. Comment emprunts-service appelle-t-il livres-service dans compose ?
5. Pourquoi copier `package.json` avant le reste du code ?
6. Où met-on le secret JWT, et pourquoi jamais dans le code ?

---

## Les architectures qui expliquent Docker

### 1. Machine virtuelle contre conteneur

La machine virtuelle embarque un système complet. Le conteneur partage le noyau de la machine : il est léger et démarre en secondes.

```mermaid
flowchart TB
    subgraph VM["Machine virtuelle — lourde, minutes"]
        A1["Application"] --> G1["Système invité complet"]
        A2["Application"] --> G2["Système invité complet"]
        G1 --> H1["Hyperviseur"]
        G2 --> H1
        H1 --> OS1["Système de la machine"]
        OS1 --> HW1["Matériel"]
    end
    subgraph CT["Conteneur Docker — léger, secondes"]
        B1["Application + dépendances"] --> D["Docker"]
        B2["Application + dépendances"] --> D
        B3["Application + dépendances"] --> D
        D --> OS2["Système de la machine — noyau partagé"]
        OS2 --> HW2["Matériel"]
    end
```

### 2. Le chemin : Dockerfile, image, conteneur

```mermaid
flowchart LR
    DF["Dockerfile<br/>la recette"] -->|docker build| IMG["Image<br/>la boîte figée"]
    IMG -->|docker run| C1["Conteneur 1<br/>en cours d'exécution"]
    IMG -->|docker run| C2["Conteneur 2<br/>même image, autre exemplaire"]
    IMG -->|docker push| REG["Docker Hub<br/>l'entrepôt d'images"]
    REG -->|docker pull| IMG2["Image récupérée<br/>sur un autre PC"]
```

À retenir : une image, plusieurs conteneurs. On ne modifie jamais un conteneur en cours : on reconstruit l'image.

### 3. Les couches d'une image

Chaque ligne du Dockerfile crée une couche. Docker met les couches en cache : si `package.json` ne change pas, l'installation des dépendances n'est pas refaite.

```mermaid
flowchart TB
    L4["Couche 4 — CMD node server.js<br/>la commande de démarrage"]
    L3["Couche 3 — COPY . .<br/>le code du service"]
    L2["Couche 2 — RUN npm install<br/>les dépendances — mise en cache"]
    L1["Couche 1 — FROM node:22-alpine<br/>Node.js de base"]
    L4 --> L3 --> L2 --> L1
```

C'est pour ça qu'on copie `package.json` avant le code : le code change souvent, les dépendances rarement.

### 4. Avant / après : lancer la bibliothèque

```mermaid
flowchart TB
    subgraph AVANT["Avant Docker — 7 terminaux, 7 commandes"]
        T1["Terminal 1 : node livres"] 
        T2["Terminal 2 : node emprunts"]
        T3["Terminal 3 : node auth"]
        T4["Terminal 4 à 7 : les autres services"]
        T1 --- T2 --- T3 --- T4
    end
    subgraph APRES["Avec Docker — 1 commande"]
        CMD["docker compose up"] --> ALL["Les 7 conteneurs démarrent ensemble"]
    end
```

### 5. L'architecture de notre bibliothèque en conteneurs

Le client ne parle qu'à la gateway. Dans le réseau créé par compose, chaque service est appelé par son nom : `http://livres-service:4000`, jamais `localhost`.

```mermaid
flowchart TD
    Client["Client : navigateur, curl, Postman"] --> GW["gateway : 3000<br/>point d'entrée unique"]
    subgraph RESEAU["Réseau Docker Compose — les services s'appellent par leur nom"]
        GW --> L["livres-service : 4000"]
        GW --> E["emprunts-service : 4001"]
        GW --> A["auth-service : 4002"]
        GW --> AD["adherents-service : 4003"]
        GW --> P["paiement-service : 4004"]
        GW --> N["notification-service : 4005"]
        E -.->|http://livres-service:4000| L
        E -.->|http://adherents-service:4003| AD
        P -.->|http://emprunts-service:4001| E
        N -.->|http://emprunts-service:4001| E
        GW -.->|vérifie le token JWT| A
    end
```

### 6. Le port : la porte du conteneur

Sans `-p`, le service tourne dans sa boîte fermée. L'option `-p 4000:4000` ouvre une porte entre le PC et le conteneur.

```mermaid
flowchart LR
    NAV["Navigateur sur le PC<br/>localhost:4000"] -->|"-p 4000:4000<br/>la porte"| CONT["Conteneur livres-service<br/>port 4000 à l'intérieur"]
    CONT --> APP["Express répond :<br/>la liste des livres"]
```
