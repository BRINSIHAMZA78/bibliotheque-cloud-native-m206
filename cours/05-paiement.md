# Étape 4 : paiement

> Statut : **fait, testé.** Le service des amendes et des paiements, construit et vérifié avec curl.

## Objectif

Créer **paiement-service (port 4004)** : calculer les amendes de retard et enregistrer les paiements de la bibliothèque.

## Ce qu'on construit

### paiement-service (port 4004)

Ses données : les amendes et les paiements. Chaque amende est liée à un emprunt, chaque paiement est lié à une amende.

Une amende :

```json
{
  "id": 1,
  "empruntId": 1,
  "adherentId": 1,
  "joursRetard": 7,
  "montant": 35,
  "payee": false,
  "dateCreation": "2026-12-05"
}
```

Un paiement :

```json
{
  "id": 1,
  "amendeId": 1,
  "montant": 35,
  "datePaiement": "2026-12-05"
}
```

Ses routes :

| Méthode | URL | Action |
| --- | --- | --- |
| GET | `/paiement/amendes` | Lister toutes les amendes |
| GET | `/paiement/amendes/:id` | Afficher une amende |
| POST | `/paiement/amendes` | Calculer et créer l'amende d'un emprunt |
| GET | `/paiement/paiements` | Lister tous les paiements |
| GET | `/paiement/paiements/:id` | Afficher un paiement |
| POST | `/paiement/paiements` | Payer une amende |

### Le calcul de l'amende : 5 MAD par jour de retard

La règle est simple : **5 dirhams (MAD) par jour de retard, après la date limite de retour**.

```
montant = jours de retard × 5 MAD
```

Exemples :

| Situation | Jours de retard | Montant |
| --- | --- | --- |
| Rendu à temps (ou en avance) | 0 | 0 MAD |
| 3 jours de retard | 3 | 15 MAD |
| 7 jours de retard | 7 | 35 MAD |

Comment on compte les jours :

- Si le livre **n'est pas rendu** : on compare **aujourd'hui** avec la date limite (`dateRetour`).
- Si le livre **est rendu** : on compare la **vraie date de retour** (`dateRetourEffectif`) avec la date limite.
- Si le livre est rendu en avance, le nombre de jours est négatif — on le ramène à 0 avec `Math.max(0, ...)`.

C'est **paiement-service** qui calcule l'amende : il récupère l'emprunt par un appel HTTP vers emprunts-service (port 4001), puis il calcule. Emprunts-service ne connaît pas les amendes, paiement-service ne connaît pas les livres : chacun sa responsabilité.

```text
paiement-service (4004) ── GET /emprunts/:id ──> emprunts-service (4001)
```

## Commandes

À faire chez soi, avec connexion (pas d'internet en salle).

**Étape 1 — Retourne dans le dossier du projet :**

```bash
cd ..
```

- Ce que fait la commande : `cd ..` remonte d'un dossier. Tu étais dans `auth-service`, tu reviens dans `bibliotheque`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `bibliotheque`.

**Étape 2 — Crée le dossier du service :**

```bash
mkdir paiement-service
```

- Ce que fait la commande : elle crée un dossier qui s'appelle `paiement-service`, à côté des autres.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `paiement-service` dans la liste.

**Étape 3 — Entre dans ce dossier :**

```bash
cd paiement-service
```

- Ce que fait la commande : elle entre dans le dossier `paiement-service`.
- Ce que tu dois voir : rien. Vérifie avec `pwd` : le chemin doit se terminer par `paiement-service`.

**Étape 4 — Crée le fichier package.json :**

```bash
npm init -y
```

- Ce que fait la commande : elle crée `package.json` (la carte d'identité du service).
- Ce que tu dois voir : une ligne `Wrote to .../package.json:` puis le contenu du fichier.

**Étape 5 — Installe Express :**

```bash
npm install express@4.21.2
```

- Ce que fait la commande : elle télécharge Express (version 4.21.2, celle du cours) et l'installe dans `node_modules/`.
- Ce que tu dois voir : une ligne qui commence par `added` et se termine par `packages`. Vérifie avec `ls` : `node_modules` et `package-lock.json` doivent apparaître.

**Étape 6 — Crée les dossiers `data` et `routes` :**

```bash
mkdir data routes
```

- Ce que fait la commande : elle crée les deux dossiers d'un coup.
- Ce que tu dois voir : rien. Vérifie avec `ls` : tu dois voir `data` et `routes`.

**Étape 7 — Crée les 3 fichiers :**

Dans VS Code, crée `server.js` (à la racine), `data/paiement.js` (dans `data`) et `routes/paiement.js` (dans `routes`). Ou, dans le terminal :

```bash
touch server.js data/paiement.js routes/paiement.js
```

Ensuite, copie le code de la section ci-dessous dans chaque fichier.

**Étape 8 — Lance le service pour vérifier :**

```bash
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4004`. Arrête-le avec `Ctrl+C`.

## Code

Structure du projet :

```text
paiement-service/
├── data/
│   └── paiement.js      ← les données (tableaux des amendes et des paiements, en mémoire)
├── routes/
│   └── paiement.js      ← les routes des amendes et des paiements
├── package.json
└── server.js            ← point d'entrée, port 4004
```

`server.js` : même structure que les autres services, avec `PORT = 4004` et le montage sous `/paiement`. Le code complet est dans le dossier [`code/paiement-service/`](../code/paiement-service/).

`data/paiement.js` :

```js
// data/paiement.js — les données du service, en mémoire.
// Pas de base de données pour l'instant : les amendes et les paiements sont dans des tableaux.
// Ils repartent à zéro à chaque redémarrage du serveur.
// La base MongoDB viendra après le découpage (étape 7).

// Une amende :
// - empruntId : l'emprunt concerné (l'emprunt est dans emprunts-service, on ne garde que son id).
// - adherentId : l'adhérent qui doit payer.
// - joursRetard : le nombre de jours de retard.
// - montant : l'amende en dirhams (MAD) : 5 MAD par jour de retard.
// - payee : false tant que l'amende n'est pas payée.
// - dateCreation : la date de création de l'amende.

// Un paiement :
// - amendeId : l'amende payée.
// - montant : le montant payé, en dirhams (MAD).
// - datePaiement : la date du paiement.

// db : un seul objet qui contient tout.
const db = {
  amendes: [],
  paiements: [],
  prochainAmendeId: 1,
  prochainPaiementId: 1
};

// module.exports : on partage cet objet avec les autres fichiers.
// routes/paiement.js le récupère avec require('../data/paiement').
module.exports = db;
```

`routes/paiement.js` — la route POST /amendes, le cœur de l'étape :

```js
// POST /paiement/amendes — calculer et créer l'amende d'un emprunt.
// Le client envoie { empruntId }.
// async : la route attend la réponse d'emprunts-service (await + fetch).
router.post('/amendes', async (req, res) => {
  try {
    const { empruntId } = req.body;

    // 1. Récupérer l'emprunt (appel HTTP vers emprunts-service, port 4001).
    const reponse = await fetch(`${EMPRUNTS_URL}/emprunts/${empruntId}`);
    // reponse.ok est faux quand le service répond 404 : l'emprunt n'existe pas.
    if (!reponse.ok) {
      return res.status(404).json({ erreur: 'Emprunt introuvable' });
    }
    // .json() : on transforme la réponse HTTP en objet JavaScript.
    const emprunt = await reponse.json();

    // 2. Refuser de créer deux fois une amende pour le même emprunt.
    const dejaCreee = db.amendes.find(a => a.empruntId === emprunt.id && !a.payee);
    if (dejaCreee) {
      return res.status(400).json({ erreur: 'Amende déjà créée pour cet emprunt' });
    }

    // 3. Calculer les jours de retard.
    // Si le livre est rendu, on compare la vraie date de retour avec la date limite.
    // Sinon, on compare aujourd'hui avec la date limite.
    const dateReference = emprunt.rendu ? emprunt.dateRetourEffectif : aujourdhui();
    // Math.max(0, ...) : si le livre n'est pas en retard, le nombre de jours est 0, jamais négatif.
    const joursRetard = Math.max(0, joursEntre(emprunt.dateRetour, dateReference));
    // Le montant : 5 MAD par jour de retard.
    const montant = joursRetard * TARIF_PAR_JOUR;

    // 4. Créer l'amende.
    const nouvelleAmende = {
      id: db.prochainAmendeId++,
      empruntId: emprunt.id,
      adherentId: emprunt.adherentId,
      joursRetard,
      montant,
      payee: false,
      dateCreation: aujourdhui()
    };
    db.amendes.push(nouvelleAmende);

    // 201 (Created) : l'amende vient d'être créée. On la renvoie.
    res.status(201).json(nouvelleAmende);
  } catch (err) {
    // fetch a échoué : emprunts-service ne répond pas (arrêté, mauvais port).
    // 503 (Service Unavailable) : le problème vient d'un autre service, pas de la requête.
    console.error(err.message);
    res.status(503).json({ erreur: 'Service indisponible' });
  }
});
```

Et la fonction qui compte les jours (en haut du fichier) :

```js
// Fonction utilitaire : le nombre de jours entre deux dates "2026-11-28" et "2026-12-05".
// On compare les dates à minuit (setHours(0, 0, 0, 0)) pour compter des jours entiers.
function joursEntre(dateDebut, dateFin) {
  const debut = new Date(dateDebut);
  debut.setHours(0, 0, 0, 0);
  const fin = new Date(dateFin);
  fin.setHours(0, 0, 0, 0);
  // Math.round : on arrondit, pour éviter les erreurs de calcul sur les heures.
  return Math.round((fin - debut) / (24 * 60 * 60 * 1000));
}
```

Et la route POST /paiements :

```js
// POST /paiement/paiements — payer une amende.
// Le client envoie { amendeId } et, s'il veut, { montant } (par défaut, le montant de l'amende).
router.post('/paiements', (req, res) => {
  const { amendeId, montant } = req.body;
  // find : on cherche l'amende à payer.
  const amende = db.amendes.find(a => a.id === parseInt(amendeId));
  if (!amende) {
    return res.status(404).json({ erreur: 'Amende introuvable' });
  }
  // Une amende déjà payée ne peut pas être payée deux fois.
  if (amende.payee) {
    return res.status(400).json({ erreur: 'Amende déjà payée' });
  }
  // On crée le paiement. montant || amende.montant : si aucun montant n'est envoyé, on paie l'amende entière.
  const nouveauPaiement = {
    id: db.prochainPaiementId++,
    amendeId: amende.id,
    montant: montant || amende.montant,
    datePaiement: aujourdhui()
  };
  db.paiements.push(nouveauPaiement);
  // On marque l'amende comme payée.
  amende.payee = true;
  // 201 (Created) : le paiement vient d'être créé. On le renvoie.
  res.status(201).json(nouveauPaiement);
});
```

## Comment lancer

Un terminal par service. Emprunts-service doit tourner, car paiement-service l'appelle. Chaque terminal s'ouvre dans le dossier `bibliotheque`.

**Terminal 1 — emprunts-service (port 4001) :**

```bash
cd emprunts-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4001`. Le terminal est bloqué.

**Terminal 2 — paiement-service (port 4004) :**

Ouvre un deuxième terminal (Terminal > Nouveau terminal), puis :

```bash
cd paiement-service
node server.js
```

- Ce que tu dois voir : `Serveur démarré : http://localhost:4004`. Le terminal est bloqué.

(Les livres et les adhérents doivent aussi tourner si on veut créer de nouveaux emprunts, mais pas pour calculer une amende sur un emprunt qui existe déjà.)

## Vérification

L'emprunt 1 des données de départ est en retard : date limite 2026-11-28, non rendu. Le 05/12/2026, ça fait 7 jours de retard, donc 35 MAD.

```bash
# Amendes
curl http://localhost:4004/paiement/amendes
curl -X POST -H "Content-Type: application/json" \
  -d '{"empruntId":1}' \
  http://localhost:4004/paiement/amendes
curl http://localhost:4004/paiement/amendes/1
curl -X POST -H "Content-Type: application/json" \
  -d '{"empruntId":1}' \
  http://localhost:4004/paiement/amendes
curl -X POST -H "Content-Type: application/json" \
  -d '{"empruntId":999}' \
  http://localhost:4004/paiement/amendes
```

Attendu :

1. `GET /paiement/amendes` renvoie `[]` au début.
2. `POST /paiement/amendes` renvoie `201` avec `{"id":1,"empruntId":1,"joursRetard":7,"montant":35,"payee":false,...}` (le nombre de jours dépend de la date du test : 5 MAD par jour).
3. Le deuxième `POST` pour le même emprunt renvoie `400 {"erreur":"Amende déjà créée pour cet emprunt"}`.
4. `POST` pour l'emprunt 999 renvoie `404 {"erreur":"Emprunt introuvable"}`.

```bash
# Paiements
curl -X POST -H "Content-Type: application/json" \
  -d '{"amendeId":1}' \
  http://localhost:4004/paiement/paiements
curl http://localhost:4004/paiement/paiements
curl -X POST -H "Content-Type: application/json" \
  -d '{"amendeId":1}' \
  http://localhost:4004/paiement/paiements
curl http://localhost:4004/paiement/amendes/1
```

Attendu :

1. `POST /paiement/paiements` renvoie `201` avec le paiement (montant 35 MAD par défaut).
2. `GET /paiement/paiements` montre le paiement.
3. Le deuxième `POST` pour la même amende renvoie `400 {"erreur":"Amende déjà payée"}`.
4. `GET /paiement/amendes/1` montre `"payee":true`.

## Erreurs fréquentes

- Créer l'amende dans emprunts-service au lieu de paiement-service : chaque service garde sa responsabilité.
- Comparer les dates avec l'heure : sans `setHours(0, 0, 0, 0)`, le nombre de jours est faux d'un jour (les heures comptent).
- Oublier `Math.max(0, ...)` : un livre rendu en avance donne des jours négatifs, donc un montant négatif.
- Oublier de vérifier que l'emprunt existe avant de calculer l'amende (appel HTTP vers emprunts-service).
- Laisser une amende sans `payee` : une amende est toujours `payee: true` ou `payee: false`, jamais entre les deux.

## À retenir

- Paiement ne connaît ni les livres ni les emprunts en détail : il reçoit un `empruntId`, il appelle emprunts-service, il calcule.
- L'amende, c'est 5 MAD par jour de retard, après la date limite. Rendu à temps = 0 MAD.
- Une amende impayée ne peut pas être créée deux fois, une amende payée ne peut pas être payée deux fois.
- Un paiement marque l'amende comme payée : les deux tableaux changent ensemble.
