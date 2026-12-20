# Essuria

**Toutes vos IA dans une application tout-en-un.**

Essuria centralise l’accès à différentes intelligences artificielles dans une expérience unique et simplifiée.

## Prototype d’interface

- Écrans Accueil et Conversation inspirés de la maquette fournie
- Interface dédiée PC avec barre latérale, suggestions et panneau des quotas/modèles
- Design mobile responsive, fond ivoire et cartes blanches arrondies
- Menu latéral, sélecteur de modèle et conversation d’exemple
- Interface en HTML, CSS et JavaScript natifs

## Compteur de crédits

Les règles du PDF sont partagées dans `server/creditRules.js` : quotas de 2,5 h et 7 jours, modèles par formule, recherche web et remboursement des réservations.

- `server/creditCounter.js` utilise un stockage en mémoire pour la démonstration.
- `server/firestoreCreditCounter.js` utilise des transactions Firestore pour la version serveur.

Pour exécuter tous les tests :

```bash
npm test
```

## Firebase Auth et Firestore

- `server/firebaseAdmin.js` initialise Firebase Admin.
- `server/firebaseAuth.js` vérifie les jetons d’authentification Firebase et extrait les jetons Bearer.
- `server/firestoreCreditCounter.js` stocke les crédits avec des transactions Firestore.
- `firestore.rules` bloque l’accès client direct aux données ; seul le serveur Admin écrit les crédits.

Configuration locale :

```bash
npm install
export FIREBASE_PROJECT_ID="votre-project-id"
export GOOGLE_APPLICATION_CREDENTIALS="/chemin/absolu/service-account.json"
```

Sur Vercel, configurez `FIREBASE_PROJECT_ID` et `FIREBASE_SERVICE_ACCOUNT` avec le JSON du compte de service. Ne committez jamais ce fichier JSON.

## Déploiement Vercel

L’interface statique est servie depuis `index.html` et les fonctions serverless sont dans `api/`.

- `GET /api/auth` retourne l’utilisateur Firebase authentifié.
- `GET /api/credits?plan=gratuit` retourne les crédits restants.
- `POST /api/credits/check` valide une réservation sans la persister.

Les appels `reserve` et `settle` resteront dans une future route serveur pour le fournisseur IA.

Pour déployer avec la CLI Vercel :

```bash
vercel link
vercel deploy
```

## Démarrage

Pour lancer l’interface en local :

```bash
python3 -m http.server 8080
```

Ouvrez ensuite `http://localhost:8080`.

La connexion aux modèles d’IA, la dictée vocale, l’ajout de fichiers et les paiements ne sont pas encore implémentés.

## Tarification

[Consultez le document de tarification](plans-tarifs.pdf).

## Contribution

Pour signaler un problème ou proposer une amélioration, ouvrez une issue sur GitHub.

## Licence

La licence du projet sera définie ultérieurement.
